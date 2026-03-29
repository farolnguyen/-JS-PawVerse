import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { nextSeq } from '../utils/sequence.js';

async function toWishlistDTO(w) {
  const p = await Product.findOne({ idProduct: w.productId }).lean();
  const img = p?.productImages?.find((i) => i.isThumbnail)?.imageUrl || p?.productImages?.[0]?.imageUrl;
  return {
    wishlistId: w.idWishlist,
    productId: w.productId,
    productName: p?.tenProduct ?? null,
    productImage: img ?? null,
    price: p?.giaBan ?? null,
    salePrice: p?.giaKhuyenMai ?? null,
    inStock: p ? p.soLuongTonKho > 0 : false,
    addedAt: w.ngayTao ? w.ngayTao.toISOString().replace(/\.\d{3}Z$/, '') : null,
  };
}

export async function addToWishlist(userId, req) {
  const p = await Product.findOne({ idProduct: req.productId });
  if (!p) throw new Error('Không tìm thấy sản phẩm');
  const n = await Wishlist.countDocuments({ userId });
  if (n >= 50) throw new Error('Danh sách yêu thích tối đa 50 sản phẩm');
  let w = await Wishlist.findOne({ userId, productId: req.productId });
  if (!w) {
    w = await Wishlist.create({
      idWishlist: await nextSeq('wishlist'),
      userId,
      productId: req.productId,
    });
  }
  return toWishlistDTO(w.toObject());
}

export async function getUserWishlist(userId) {
  const list = await Wishlist.find({ userId }).sort({ ngayTao: -1 }).lean();
  return Promise.all(list.map(toWishlistDTO));
}

export async function removeFromWishlist(wishlistId, userId) {
  const r = await Wishlist.deleteOne({ idWishlist: wishlistId, userId });
  if (r.deletedCount === 0) throw new Error('Không tìm thấy yêu thích');
}

export async function removeProductFromWishlist(userId, productId) {
  await Wishlist.deleteOne({ userId, productId });
}

export async function isInWishlist(userId, productId) {
  const w = await Wishlist.findOne({ userId, productId });
  return !!w;
}
