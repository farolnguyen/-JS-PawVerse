import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Product from '../models/Product.js';
import { nextSeq } from '../utils/sequence.js';

async function categoryProductCount(id) {
  return Product.countDocuments({ categoryId: id });
}

async function brandProductCount(id) {
  return Product.countDocuments({ brandId: id });
}

export async function getActiveCategories() {
  const list = await Category.find({ trangThai: 'Hoạt động' }).sort({ idCategory: 1 }).lean();
  return Promise.all(
    list.map(async (c) => ({
      idCategory: c.idCategory,
      tenCategory: c.tenCategory,
      moTa: c.moTa,
      hinhAnh: c.hinhAnh,
      trangThai: c.trangThai,
      productCount: await categoryProductCount(c.idCategory),
    }))
  );
}

export async function getAllCategories() {
  const list = await Category.find().sort({ idCategory: 1 }).lean();
  return Promise.all(
    list.map(async (c) => ({
      idCategory: c.idCategory,
      tenCategory: c.tenCategory,
      moTa: c.moTa,
      hinhAnh: c.hinhAnh,
      trangThai: c.trangThai,
      productCount: await categoryProductCount(c.idCategory),
    }))
  );
}

export async function getCategoryById(id) {
  const c = await Category.findOne({ idCategory: id }).lean();
  if (!c) throw new Error('Không tìm thấy category');
  return {
    idCategory: c.idCategory,
    tenCategory: c.tenCategory,
    moTa: c.moTa,
    hinhAnh: c.hinhAnh,
    trangThai: c.trangThai,
    productCount: await categoryProductCount(c.idCategory),
  };
}

export async function createCategory(req) {
  const id = await nextSeq('category');
  let trangThai = req.trangThai;
  if (!trangThai?.trim()) trangThai = 'Hoạt động';
  const c = await Category.create({
    idCategory: id,
    tenCategory: req.tenCategory,
    moTa: req.moTa,
    hinhAnh: req.hinhAnh,
    trangThai,
  });
  return getCategoryById(c.idCategory);
}

export async function updateCategory(id, req) {
  const c = await Category.findOne({ idCategory: id });
  if (!c) throw new Error('Không tìm thấy category');
  c.tenCategory = req.tenCategory;
  c.moTa = req.moTa;
  if (req.hinhAnh != null) c.hinhAnh = req.hinhAnh;
  if (req.trangThai?.trim()) c.trangThai = req.trangThai;
  await c.save();
  return getCategoryById(id);
}

export async function deleteCategory(id) {
  const n = await Product.countDocuments({ categoryId: id });
  if (n > 0) throw new Error('Không thể xóa category đang có sản phẩm');
  await Category.deleteOne({ idCategory: id });
}

export async function getActiveBrands() {
  const list = await Brand.find({ trangThai: 'Hoạt động' }).sort({ idBrand: 1 }).lean();
  return Promise.all(
    list.map(async (b) => ({
      idBrand: b.idBrand,
      tenBrand: b.tenBrand,
      moTa: b.moTa,
      logo: b.logo,
      trangThai: b.trangThai,
      productCount: await brandProductCount(b.idBrand),
    }))
  );
}

export async function getAllBrands() {
  const list = await Brand.find().sort({ idBrand: 1 }).lean();
  return Promise.all(
    list.map(async (b) => ({
      idBrand: b.idBrand,
      tenBrand: b.tenBrand,
      moTa: b.moTa,
      logo: b.logo,
      trangThai: b.trangThai,
      productCount: await brandProductCount(b.idBrand),
    }))
  );
}

export async function getBrandById(id) {
  const b = await Brand.findOne({ idBrand: id }).lean();
  if (!b) throw new Error('Không tìm thấy brand');
  return {
    idBrand: b.idBrand,
    tenBrand: b.tenBrand,
    moTa: b.moTa,
    logo: b.logo,
    trangThai: b.trangThai,
    productCount: await brandProductCount(b.idBrand),
  };
}

export async function createBrand(req) {
  const id = await nextSeq('brand');
  let trangThai = req.trangThai;
  if (!trangThai?.trim()) trangThai = 'Hoạt động';
  await Brand.create({
    idBrand: id,
    tenBrand: req.tenBrand,
    moTa: req.moTa,
    logo: req.logo,
    trangThai,
  });
  return getBrandById(id);
}

export async function updateBrand(id, req) {
  const b = await Brand.findOne({ idBrand: id });
  if (!b) throw new Error('Không tìm thấy brand');
  b.tenBrand = req.tenBrand;
  b.moTa = req.moTa;
  if (req.logo != null) b.logo = req.logo;
  if (req.trangThai?.trim()) b.trangThai = req.trangThai;
  await b.save();
  return getBrandById(id);
}

export async function findCategoryByName(tenCategory) {
  return Category.findOne({ tenCategory }).lean();
}

export async function findBrandByName(tenBrand) {
  return Brand.findOne({ tenBrand }).lean();
}

export async function deleteBrand(id) {
  const n = await Product.countDocuments({ brandId: id });
  if (n > 0) throw new Error('Không thể xóa brand đang có sản phẩm');
  await Brand.deleteOne({ idBrand: id });
}
