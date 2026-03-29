import Review from '../models/Review.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import { nextSeq } from '../utils/sequence.js';
import { springPage } from '../utils/page.js';
import { toIso } from '../utils/dates.js';
import { analyzeContent } from './profanityFilter.js';
import * as productService from './productService.js';
import * as notificationService from './notificationService.js';

async function findUnreviewedDeliveredOrders(userId, productId) {
  const orders = await Order.find({
    userId,
    trangThaiOrder: 'DELIVERED',
    'orderItems.productId': productId,
  }).sort({ ngayTao: -1 });

  const out = [];
  for (const o of orders) {
    const hasItem = (o.orderItems || []).some((i) => i.productId === productId);
    if (!hasItem) continue;
    const exists = await Review.findOne({
      userId,
      productId,
      orderId: o.idOrder,
      isDeleted: { $ne: true },
    });
    if (!exists) out.push(o);
  }
  return out;
}

async function toReviewDTO(r) {
  const [p, u, staff] = await Promise.all([
    Product.findOne({ idProduct: r.productId }).lean(),
    User.findOne({ idUser: r.userId }).lean(),
    r.staffReplyUserId ? User.findOne({ idUser: r.staffReplyUserId }).lean() : null,
  ]);
  return {
    reviewId: r.idReview,
    productId: r.productId,
    productName: p?.tenProduct ?? null,
    productThumbnail: p?.productImages?.find((i) => i.isThumbnail)?.imageUrl || p?.productImages?.[0]?.imageUrl,
    userId: r.userId,
    userName: u?.username,
    userFullName: u?.fullName,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.ngayTao ? toIso(r.ngayTao) : null,
    updatedAt: r.ngayCapNhat ? toIso(r.ngayCapNhat) : null,
    isVerifiedPurchase: r.isVerifiedPurchase,
    contentWarningLevel: r.contentWarningLevel,
    isHidden: r.isHidden,
    editCount: r.editCount,
    staffReply: r.staffReply ?? null,
    staffReplyUserName: staff?.fullName ?? null,
    staffReplyDate: r.staffReplyDate ? toIso(r.staffReplyDate) : null,
  };
}

export async function createReview(userId, req) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  const product = await Product.findOne({ idProduct: req.productId });
  if (!product) throw new Error('Không tìm thấy sản phẩm');
  if (!product.isEnabled) throw new Error('Sản phẩm này đã bị xóa, không thể đánh giá');

  const unreviewed = await findUnreviewedDeliveredOrders(userId, req.productId);
  if (!unreviewed.length) {
    const any = await Order.findOne({
      userId,
      trangThaiOrder: 'DELIVERED',
      'orderItems.productId': req.productId,
    });
    if (!any) {
      throw new Error('Bạn chỉ có thể đánh giá sản phẩm từ đơn hàng đã giao thành công');
    }
    throw new Error('Bạn đã đánh giá tất cả các lần mua sản phẩm này rồi');
  }
  const order = unreviewed[0];
  const dup = await Review.findOne({
    userId,
    productId: req.productId,
    orderId: order.idOrder,
    isDeleted: { $ne: true },
  });
  if (dup) throw new Error('Đơn hàng này đã được đánh giá rồi');

  const level = analyzeContent(req.comment);
  if (level === 'SEVERE') {
    throw new Error(
      'Bình luận chứa nội dung không phù hợp và vi phạm quy tắc cộng đồng. Vui lòng chỉnh sửa lại nội dung.'
    );
  }
  const isHidden = level === 'MILD';
  const idReview = await nextSeq('review');
  await Review.create({
    idReview,
    userId,
    productId: req.productId,
    orderId: order.idOrder,
    rating: req.rating,
    comment: req.comment,
    isVerifiedPurchase: true,
    contentWarningLevel: level,
    isHidden,
    editCount: 0,
  });
  await productService.updateProductRating(req.productId);
  const r = await Review.findOne({ idReview }).lean();
  return toReviewDTO(r);
}

export async function updateReview(reviewId, userId, req) {
  const r = await Review.findOne({ idReview: reviewId });
  if (!r) throw new Error('Không tìm thấy đánh giá');
  if (r.userId !== userId) throw new Error('Bạn không có quyền chỉnh sửa đánh giá này');
  if (r.isDeleted) throw new Error('Đánh giá đã bị xóa');
  if (r.editCount >= 2) throw new Error('Bạn đã chỉnh sửa đánh giá tối đa 2 lần');
  const level = analyzeContent(req.comment);
  if (level === 'SEVERE') {
    throw new Error(
      'Bình luận chứa nội dung không phù hợp và vi phạm quy tắc cộng đồng. Vui lòng chỉnh sửa lại nội dung.'
    );
  }
  r.rating = req.rating;
  r.comment = req.comment;
  r.editCount = (r.editCount || 0) + 1;
  r.contentWarningLevel = level;
  r.isHidden = level === 'MILD';
  await r.save();
  await productService.updateProductRating(r.productId);
  return toReviewDTO(r.toObject());
}

export async function deleteReview(reviewId, userId) {
  const r = await Review.findOne({ idReview: reviewId });
  if (!r) throw new Error('Không tìm thấy đánh giá');
  if (r.userId !== userId) throw new Error('Bạn không có quyền xóa đánh giá này');
  if (r.isDeleted) throw new Error('Đánh giá đã bị xóa');
  r.isDeleted = true;
  await r.save();
  await productService.updateProductRating(r.productId);
}

export async function getProductReviews(productId, ratingFilter, page, size) {
  const q = { productId, isDeleted: { $ne: true } };
  if (ratingFilter != null) q.rating = ratingFilter;
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Review.find(q).sort({ ngayTao: -1 }).skip(skip).limit(size).lean(),
    Review.countDocuments(q),
  ]);
  const content = await Promise.all(rows.map(toReviewDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getRatingDistribution(productId) {
  const rows = await Review.aggregate([
    { $match: { productId, isDeleted: { $ne: true } } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    distribution[row._id] = row.count;
    total += row.count;
    sum += row._id * row.count;
  }
  return {
    distribution,
    totalReviews: total,
    avgRating: total > 0 ? Math.round((sum / total) * 10) / 10 : 0,
  };
}

export async function canUserReviewProduct(userId, productId) {
  const list = await findUnreviewedDeliveredOrders(userId, productId);
  return list.length > 0;
}

export async function getUserReviews(userId, page, size) {
  const skip = page * size;
  const q = { userId, isDeleted: { $ne: true } };
  const [rows, total] = await Promise.all([
    Review.find(q).sort({ ngayTao: -1 }).skip(skip).limit(size).lean(),
    Review.countDocuments(q),
  ]);
  const content = await Promise.all(rows.map(toReviewDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function addStaffReply(reviewId, staffUserId, req) {
  const r = await Review.findOne({ idReview: reviewId });
  if (!r) throw new Error('Không tìm thấy đánh giá');
  if (r.isDeleted) throw new Error('Không thể phản hồi đánh giá đã xóa');
  if (r.staffReply?.trim()) throw new Error('Đánh giá này đã được phản hồi rồi');
  const staff = await User.findOne({ idUser: staffUserId });
  if (!staff) throw new Error('Không tìm thấy nhân viên');
  const level = analyzeContent(req.reply);
  if (level === 'SEVERE') throw new Error('Phản hồi chứa nội dung không phù hợp.');
  r.staffReply = req.reply;
  r.staffReplyUserId = staffUserId;
  r.staffReplyDate = new Date();
  await r.save();
  try {
    await notificationService.createNotification(
      r.userId,
      'Phản hồi đánh giá từ PawVerse',
      `Nhân viên đã phản hồi đánh giá của bạn.`,
      'REVIEW_REPLY'
    );
  } catch {
    /* ignore */
  }
  return toReviewDTO(r.toObject());
}
