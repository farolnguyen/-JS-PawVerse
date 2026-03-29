import { v4 as uuidv4 } from 'uuid';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Voucher from '../models/Voucher.js';
import { nextSeq } from '../utils/sequence.js';
import { springPage } from '../utils/page.js';
import { toIso } from '../utils/dates.js';
import * as productService from './productService.js';
import * as emailService from './emailService.js';
import * as activityLogService from './activityLogService.js';
import * as notificationService from './notificationService.js';
import * as voucherService from './voucherService.js';

function shipFee(city) {
  if (!city) return 50000;
  if (city.includes('Hồ Chí Minh') || city.includes('Hà Nội')) return 30000;
  return 50000;
}

function priceLine(p) {
  return p.giaKhuyenMai != null ? p.giaKhuyenMai : p.giaBan;
}

function thumb(p) {
  const imgs = p.productImages || [];
  return imgs.find((i) => i.isThumbnail)?.imageUrl || imgs[0]?.imageUrl || null;
}

async function orderToDTO(o) {
  const items = (o.orderItems || []).map((it) => ({
    orderItemId: it.orderItemId,
    productId: it.productId,
    productName: it.tenProduct,
    productImage: it.hinhAnh,
    price: it.donGia,
    quantity: it.soLuong,
    total: it.thanhTien,
  }));
  return {
    orderId: o.idOrder,
    orderNumber: o.maOrder,
    userId: o.userId,
    customerName: o.hoTen,
    customerEmail: o.email,
    customerPhone: o.soDienThoai,
    shippingAddress: o.diaChiGiaoHang,
    shippingWard: o.phuongXa,
    shippingDistrict: o.quanHuyen,
    shippingCity: o.tinhThanhPho,
    orderStatus: o.trangThaiOrder,
    paymentMethod: o.phuongThucThanhToan,
    paymentStatus: o.trangThaiThanhToan,
    totalAmount: o.tongTien,
    shippingFee: o.phiVanChuyen,
    discountAmount: o.tienGiamGia,
    finalAmount: o.tongTienCuoiCung,
    voucherCode: o.maVoucherSnapshot ?? null,
    orderNote: o.ghiChu,
    items,
    orderDate: o.ngayDatHang ? toIso(o.ngayDatHang) : null,
    estimatedDelivery: o.ngayGiaoHangDuKien ? toIso(o.ngayGiaoHangDuKien) : null,
    actualDelivery: o.ngayGiaoHangThucTe ? toIso(o.ngayGiaoHangThucTe) : null,
  };
}

export async function createOrder(userId, req) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy user');
  const cart = await Cart.findOne({ userId });
  const cartItems = cart?.items || [];
  if (!cartItems.length) throw new Error('Giỏ hàng trống');

  const lines = [];
  for (const ci of cartItems) {
    const p = await Product.findOne({ idProduct: ci.productId });
    if (!p) throw new Error('Sản phẩm không tồn tại');
    if (!p.isEnabled) throw new Error(`Sản phẩm ${p.tenProduct} không còn bán`);
    if (p.soLuongTonKho < ci.soLuong) throw new Error(`Sản phẩm ${p.tenProduct} không đủ hàng`);
    lines.push({ cartLine: ci, product: p });
  }

  let totalAmount = 0;
  for (const { cartLine, product: p } of lines) {
    const pr = priceLine(p);
    totalAmount += pr * cartLine.soLuong;
  }

  let shippingFeeVal = shipFee(req.shippingCity);
  let discountAmount = 0;
  let voucher = null;
  if (req.voucherCode?.trim()) {
    const code = req.voucherCode.trim().toUpperCase();
    voucher = await Voucher.findOne({ maVoucher: code, isActive: true });
    if (!voucher) throw new Error('Mã giảm giá không hợp lệ');
    await voucherService.validateVoucher(code); // throws if invalid dates/usage

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (totalAmount < (voucher.minOrderAmount || 0)) {
      throw new Error('Đơn hàng chưa đủ giá trị tối thiểu để áp dụng voucher');
    }

    if (voucher.voucherType === 'PERCENTAGE') {
      discountAmount = (totalAmount * (voucher.discountPercentage || 0)) / 100;
      if (voucher.maxDiscountAmount != null && discountAmount > voucher.maxDiscountAmount) {
        discountAmount = voucher.maxDiscountAmount;
      }
    } else if (voucher.voucherType === 'FIXED_AMOUNT') {
      discountAmount = voucher.discountValue || 0;
    } else if (voucher.voucherType === 'FREE_SHIPPING') {
      discountAmount = 0;
      shippingFeeVal = 0;
    }
  }

  const finalAmount = totalAmount + shippingFeeVal - discountAmount;
  const orderNumber = `ORD${uuidv4().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  const idOrder = await nextSeq('order');

  const orderItems = [];
  for (const { cartLine, product: p } of lines) {
    const pr = priceLine(p);
    const img = thumb(p);
    orderItems.push({
      orderItemId: await nextSeq('orderItem'),
      productId: p.idProduct,
      tenProduct: p.tenProduct,
      hinhAnh: img,
      donGia: pr,
      soLuong: cartLine.soLuong,
      thanhTien: pr * cartLine.soLuong,
    });
  }

  const order = await Order.create({
    idOrder,
    userId,
    maOrder: orderNumber,
    tenKhachHang: req.fullName,
    hoTen: req.fullName,
    email: req.email,
    soDienThoai: req.phone,
    diaChiGiaoHang: req.shippingAddress,
    phuongXa: req.shippingWard,
    quanHuyen: req.shippingDistrict,
    tinhThanhPho: req.shippingCity,
    idVoucher: voucher?.idVoucher,
    maVoucherSnapshot: voucher?.maVoucher,
    phiVanChuyen: shippingFeeVal,
    tongTienSanPham: totalAmount,
    tongTien: totalAmount,
    tienGiamGia: discountAmount,
    tongTienCuoiCung: finalAmount,
    trangThaiOrder: 'PENDING',
    phuongThucThanhToan: req.paymentMethod,
    trangThaiThanhToan: 'UNPAID',
    ghiChu: req.note,
    ngayDatHang: new Date(),
    ngayGiaoHangDuKien: new Date(Date.now() + 3 * 86400000),
    orderItems,
  });

  for (const { cartLine, product: p } of lines) {
    await productService.updateProductStock(p.idProduct, cartLine.soLuong);
  }
  if (voucher) {
    voucher.usedCount = (voucher.usedCount || 0) + 1;
    await voucher.save();
  }
  if (cart) {
    cart.items = [];
    await cart.save();
  }

  try {
    if (
      user.emailVerified &&
      user.email &&
      !user.email.endsWith('.oauth')
    ) {
      await emailService.sendOrderConfirmation(
        user.email,
        orderNumber,
        `${finalAmount} đ`
      );
    }
  } catch {
    /* ignore */
  }

  return orderToDTO(order.toObject());
}

export async function getOrderById(orderId, userId) {
  const o = await Order.findOne({ idOrder: orderId }).lean();
  if (!o) throw new Error('Không tìm thấy đơn hàng');
  if (o.userId !== userId) throw new Error('Bạn không có quyền xem đơn hàng này');
  return orderToDTO(o);
}

export async function getOrderByIdForAdmin(orderId) {
  const o = await Order.findOne({ idOrder: orderId }).lean();
  if (!o) throw new Error('Không tìm thấy đơn hàng');
  return orderToDTO(o);
}

export async function getUserOrders(userId, status, page, size) {
  const q = { userId };
  if (status?.trim()) q.trangThaiOrder = status.toUpperCase();
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Order.find(q).sort({ ngayTao: -1 }).skip(skip).limit(size).lean(),
    Order.countDocuments(q),
  ]);
  const content = await Promise.all(rows.map(orderToDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getAllOrders(status, page, size) {
  const q = {};
  if (status?.trim()) q.trangThaiOrder = status.toUpperCase();
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Order.find(q).sort({ ngayDatHang: -1 }).skip(skip).limit(size).lean(),
    Order.countDocuments(q),
  ]);
  const content = await Promise.all(rows.map(orderToDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

const STATUS_FLOW = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED'];

function statusLabel(st) {
  const m = {
    PENDING: 'Chờ xác nhận',
    CONFIRMED: 'Đã xác nhận',
    SHIPPING: 'Đang giao hàng',
    DELIVERED: 'Đã giao hàng',
    CANCELLED: 'Đã hủy',
  };
  return m[st] || st;
}

async function restoreStockForOrder(o) {
  for (const it of o.orderItems || []) {
    if (!it.productId) continue;
    await Product.updateOne(
      { idProduct: it.productId },
      {
        $inc: {
          soLuongTonKho: it.soLuong,
          soLuongDaBan: -it.soLuong,
        },
      }
    );
  }
}

export async function updateOrderStatus(orderId, body) {
  const o = await Order.findOne({ idOrder: orderId });
  if (!o) throw new Error('Không tìm thấy đơn hàng');
  const current = o.trangThaiOrder;
  const newStatus = body.status;
  if (current === 'DELIVERED' || current === 'CANCELLED') {
    throw new Error('Không thể thay đổi trạng thái đơn hàng đã hoàn thành hoặc đã hủy');
  }
  if (newStatus !== 'CANCELLED') {
    const ci = STATUS_FLOW.indexOf(current);
    const ni = STATUS_FLOW.indexOf(newStatus);
    if (ni <= ci) throw new Error('Không thể hạ trạng thái đơn hàng');
  }
  o.trangThaiOrder = newStatus;
  if (newStatus === 'DELIVERED') {
    o.ngayGiaoHangThucTe = new Date();
    o.trangThaiThanhToan = 'PAID';
  } else if (newStatus === 'CANCELLED') {
    await restoreStockForOrder(o);
  }
  await o.save();

  await activityLogService.logActivity(
    o.userId,
    'UPDATE',
    'Order',
    orderId,
    current,
    newStatus
  );
  await notificationService.createNotification(
    o.userId,
    `Đơn hàng #${o.maOrder} - ${statusLabel(newStatus)}`,
    `Đơn hàng của bạn đã được cập nhật sang trạng thái: ${statusLabel(newStatus)}`,
    'ORDER_STATUS_UPDATE'
  );
  return orderToDTO(o.toObject());
}

export async function cancelOrder(orderId, userId) {
  const o = await Order.findOne({ idOrder: orderId });
  if (!o) throw new Error('Không tìm thấy đơn hàng');
  if (o.userId !== userId) throw new Error('Bạn không có quyền hủy đơn hàng này');
  if (o.trangThaiOrder !== 'PENDING') {
    throw new Error('Không thể hủy đơn hàng đang xử lý');
  }
  o.trangThaiOrder = 'CANCELLED';
  await restoreStockForOrder(o);
  await o.save();
}
