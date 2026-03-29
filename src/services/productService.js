import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import { nextSeq } from '../utils/sequence.js';
import { springPage } from '../utils/page.js';
import { toIso } from '../utils/dates.js';

function sortField(key) {
  const m = { ngayTao: 'ngayTao', giaBan: 'giaBan', tenProduct: 'tenProduct' };
  return m[key] || 'ngayTao';
}

export async function toProductDTO(p) {
  const [cat, br] = await Promise.all([
    Category.findOne({ idCategory: p.categoryId }).lean(),
    Brand.findOne({ idBrand: p.brandId }).lean(),
  ]);
  const images = p.productImages || [];
  const thumb =
    images.find((i) => i.isThumbnail) || (images.length ? images[0] : null);
  return {
    idProduct: p.idProduct,
    tenProduct: p.tenProduct,
    moTa: p.moTa,
    giaBan: p.giaBan,
    giaGoc: p.giaGoc ?? null,
    soLuongTonKho: p.soLuongTonKho,
    soLuongDaBan: p.soLuongDaBan,
    avgRating: p.avgRating,
    totalReviews: p.totalReviews,
    isEnabled: p.isEnabled,
    isFeatured: p.isFeatured,
    thumbnailUrl: thumb?.imageUrl ?? null,
    imageUrls: images.map((i) => i.imageUrl),
    categoryId: p.categoryId,
    categoryName: cat?.tenCategory ?? null,
    brandId: p.brandId,
    brandName: br?.tenBrand ?? null,
    ngayTao: p.ngayTao ? toIso(p.ngayTao) : null,
  };
}

function buildProductQuery(req, { admin }) {
  const q = {};
  if (!admin) q.isEnabled = true;
  else if (req.isEnabled != null && req.isEnabled !== '') {
    q.isEnabled = req.isEnabled === true || req.isEnabled === 'true';
  }
  if (req.keyword?.trim()) {
    const rx = new RegExp(req.keyword.trim(), 'i');
    q.$or = [{ tenProduct: rx }, { moTa: rx }];
  }
  if (req.categoryId != null && req.categoryId !== '') q.categoryId = Number(req.categoryId);
  if (req.brandId != null && req.brandId !== '') q.brandId = Number(req.brandId);
  if (req.minPrice != null && req.minPrice !== '') q.giaBan = { ...(q.giaBan || {}), $gte: Number(req.minPrice) };
  if (req.maxPrice != null && req.maxPrice !== '')
    q.giaBan = { ...(q.giaBan || {}), $lte: Number(req.maxPrice) };
  if (req.minRating != null && req.minRating !== '') q.avgRating = { $gte: Number(req.minRating) };
  return q;
}

export async function searchProducts(req) {
  const page = Number(req.page ?? 0);
  const size = Number(req.size ?? 20);
  const sortBy = sortField(req.sortBy || 'ngayTao');
  const dir = (req.sortDirection || 'DESC').toUpperCase() === 'ASC' ? 1 : -1;
  const q = buildProductQuery(req, { admin: false });
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Product.find(q).sort({ [sortBy]: dir }).skip(skip).limit(size).lean(),
    Product.countDocuments(q),
  ]);
  const content = await Promise.all(rows.map(toProductDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function searchProductsForAdmin(req) {
  const page = Number(req.page ?? 0);
  const size = Number(req.size ?? 20);
  const sortBy = sortField(req.sortBy || 'ngayTao');
  const dir = (req.sortDirection || 'DESC').toUpperCase() === 'ASC' ? 1 : -1;
  const q = buildProductQuery(req, { admin: true });
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Product.find(q).sort({ [sortBy]: dir }).skip(skip).limit(size).lean(),
    Product.countDocuments(q),
  ]);
  const content = await Promise.all(rows.map(toProductDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getProductById(id) {
  const p = await Product.findOne({ idProduct: id }).lean();
  if (!p) throw new Error(`Không tìm thấy sản phẩm với ID: ${id}`);
  return toProductDTO(p);
}

export async function getFeaturedProducts() {
  const rows = await Product.find({ isEnabled: true, isFeatured: true }).lean();
  return Promise.all(rows.map(toProductDTO));
}

export async function getTopSellingProducts(limit) {
  const rows = await Product.find({ isEnabled: true })
    .sort({ soLuongDaBan: -1 })
    .limit(Number(limit) || 10)
    .lean();
  return Promise.all(rows.map(toProductDTO));
}

function mapImagesFromUrls(urls) {
  if (!urls?.length) return [];
  return urls.slice(0, 5).map((url, i) => ({
    imageUrl: String(url).trim(),
    isThumbnail: i === 0,
    displayOrder: i,
  }));
}

export async function createProduct(req) {
  const cat = await Category.findOne({ idCategory: req.categoryId });
  if (!cat) throw new Error('Không tìm thấy category');
  const br = await Brand.findOne({ idBrand: req.brandId });
  if (!br) throw new Error('Không tìm thấy brand');
  const idProduct = await nextSeq('product');
  const imgs = (req.imageUrls || [])
    .filter((u) => u && String(u).trim())
    .slice(0, 5)
    .map((url, i) => ({
      imageUrl: String(url).trim(),
      isThumbnail: i === 0,
      displayOrder: i,
    }));
  await Product.create({
    idProduct,
    tenProduct: req.tenProduct,
    moTa: req.moTa,
    categoryId: req.categoryId,
    brandId: req.brandId,
    giaBan: Number(req.giaBan),
    giaGoc: req.giaGoc != null ? Number(req.giaGoc) : undefined,
    soLuongTonKho: Number(req.soLuongTonKho),
    soLuongDaBan: 0,
    isEnabled: true,
    isFeatured: !!req.isFeatured,
    productImages: imgs,
  });
  return getProductById(idProduct);
}

export async function updateProduct(id, req) {
  const p = await Product.findOne({ idProduct: id });
  if (!p) throw new Error('Không tìm thấy sản phẩm');
  if (req.tenProduct != null) p.tenProduct = req.tenProduct;
  if (req.moTa != null) p.moTa = req.moTa;
  if (req.giaBan != null) p.giaBan = Number(req.giaBan);
  if (req.giaGoc != null) p.giaGoc = Number(req.giaGoc);
  if (req.soLuongTonKho != null) p.soLuongTonKho = Number(req.soLuongTonKho);
  if (req.categoryId != null) {
    const c = await Category.findOne({ idCategory: req.categoryId });
    if (!c) throw new Error('Không tìm thấy category');
    p.categoryId = req.categoryId;
  }
  if (req.brandId != null) {
    const b = await Brand.findOne({ idBrand: req.brandId });
    if (!b) throw new Error('Không tìm thấy brand');
    p.brandId = req.brandId;
  }
  if (req.isEnabled != null) p.isEnabled = req.isEnabled;
  if (req.isFeatured != null) p.isFeatured = req.isFeatured;
  if (req.imageUrls != null) {
    p.productImages = mapImagesFromUrls(req.imageUrls);
  }
  await p.save();
  return getProductById(id);
}

export async function deleteProduct(id) {
  const p = await Product.findOne({ idProduct: id });
  if (!p) throw new Error('Không tìm thấy sản phẩm');
  await Wishlist.deleteMany({ productId: id });
  await Cart.updateMany({}, { $pull: { items: { productId: id } } });
  await Review.deleteMany({ productId: id });
  const orders = await Order.find({ 'orderItems.productId': id });
  for (const o of orders) {
    let changed = false;
    for (const item of o.orderItems || []) {
      if (item.productId === id) {
        item.productId = null;
        changed = true;
      }
    }
    if (changed) await o.save();
  }
  await Product.deleteOne({ idProduct: id });
}

export async function updateProductStock(productId, qty) {
  const p = await Product.findOne({ idProduct: productId });
  if (!p) throw new Error('Không tìm thấy sản phẩm');
  const newStock = p.soLuongTonKho - qty;
  if (newStock < 0) throw new Error('Không đủ hàng trong kho');
  p.soLuongTonKho = newStock;
  p.soLuongDaBan = (p.soLuongDaBan || 0) + qty;
  await p.save();
}

export async function updateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { productId, isDeleted: { $ne: true } } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avg = stats[0]?.avg ?? 0;
  const count = stats[0]?.count ?? 0;
  await Product.updateOne(
    { idProduct: productId },
    { $set: { avgRating: Math.round(avg * 10) / 10, totalReviews: count } }
  );
}
