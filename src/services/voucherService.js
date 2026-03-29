import Voucher from '../models/Voucher.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import { nextSeq } from '../utils/sequence.js';
import { springPage } from '../utils/page.js';

function todayDateOnly() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function dateOnly(d) {
  if (!d) return null;
  const x = new Date(d);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate());
}

function toYMD(d) {
  if (!d) return null;
  const x = new Date(d);
  const m = `${x.getMonth() + 1}`.padStart(2, '0');
  const day = `${x.getDate()}`.padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
}

function voucherStatus(v) {
  const today = todayDateOnly();
  const start = dateOnly(v.ngayBatDau);
  const end = dateOnly(v.ngayKetThuc);
  if (!v.isActive) return 'INACTIVE';
  if (today < start) return 'UPCOMING';
  if (today > end) return 'EXPIRED';
  if (v.maxUsage != null && v.usedCount >= v.maxUsage) return 'EXHAUSTED';
  return 'ACTIVE';
}

export async function toVoucherDTO(v) {
  const [cat, br] = await Promise.all([
    v.categoryId ? Category.findOne({ idCategory: v.categoryId }).lean() : Promise.resolve(null),
    v.brandId ? Brand.findOne({ idBrand: v.brandId }).lean() : Promise.resolve(null),
  ]);
  return {
    idVoucher: v.idVoucher,
    maVoucher: v.maVoucher,
    tenVoucher: v.tenVoucher,
    moTa: v.moTa,
    voucherType: v.voucherType,
    discountValue: v.discountValue ?? null,
    discountPercentage: v.discountPercentage ?? null,
    maxDiscountAmount: v.maxDiscountAmount ?? null,
    minOrderAmount: v.minOrderAmount ?? null,
    maxUsage: v.maxUsage ?? null,
    usedCount: v.usedCount,
    ngayBatDau: toYMD(v.ngayBatDau),
    ngayKetThuc: toYMD(v.ngayKetThuc),
    isFirstTimeOnly: v.isFirstTimeOnly,
    isActive: v.isActive,
    categoryId: v.categoryId ?? null,
    categoryName: cat?.tenCategory ?? null,
    brandId: v.brandId ?? null,
    brandName: br?.tenBrand ?? null,
    status: voucherStatus(v),
  };
}

export async function validateVoucher(code) {
  const v = await Voucher.findOne({ maVoucher: code.toUpperCase(), isActive: true });
  if (!v) throw new Error('Mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa');
  const today = todayDateOnly();
  if (today < dateOnly(v.ngayBatDau)) throw new Error('Mã giảm giá chưa có hiệu lực');
  if (today > dateOnly(v.ngayKetThuc)) throw new Error('Mã giảm giá đã hết hạn');
  if (v.maxUsage != null && v.usedCount >= v.maxUsage) {
    throw new Error('Mã giảm giá đã hết lượt sử dụng');
  }
  return toVoucherDTO(v);
}

export async function getAllVouchers(page, size) {
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Voucher.find().sort({ ngayTao: -1 }).skip(skip).limit(size).lean(),
    Voucher.countDocuments(),
  ]);
  const content = await Promise.all(rows.map((x) => toVoucherDTO(x)));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getVoucherById(id) {
  const v = await Voucher.findOne({ idVoucher: id }).lean();
  if (!v) throw new Error('Không tìm thấy voucher');
  return toVoucherDTO(v);
}

function validateDiscountValues(type, percentage, fixedVal) {
  if (type === 'PERCENTAGE') {
    if (percentage == null || percentage < 1 || percentage > 100) {
      throw new Error('Phần trăm giảm giá phải từ 1 đến 100');
    }
  } else if (type === 'FIXED_AMOUNT') {
    if (fixedVal == null || Number(fixedVal) <= 0) {
      throw new Error('Số tiền giảm phải lớn hơn 0');
    }
  }
}

export async function createVoucher(req) {
  const code = req.maVoucher?.toUpperCase().trim();
  if (await Voucher.findOne({ maVoucher: code })) throw new Error('Mã voucher đã tồn tại');
  const start = new Date(req.ngayBatDau);
  const end = new Date(req.ngayKetThuc);
  if (end < start) throw new Error('Ngày kết thúc phải sau ngày bắt đầu');
  const type = req.voucherType;
  validateDiscountValues(type, req.discountPercentage, req.discountValue);
  if (req.categoryId != null && !(await Category.findOne({ idCategory: req.categoryId }))) {
    throw new Error('Không tìm thấy danh mục');
  }
  if (req.brandId != null && !(await Brand.findOne({ idBrand: req.brandId }))) {
    throw new Error('Không tìm thấy thương hiệu');
  }
  const id = await nextSeq('voucher');
  await Voucher.create({
    idVoucher: id,
    maVoucher: code,
    tenVoucher: req.tenVoucher,
    moTa: req.moTa,
    voucherType: type,
    discountValue: req.discountValue != null ? Number(req.discountValue) : undefined,
    discountPercentage: req.discountPercentage,
    maxDiscountAmount: req.maxDiscountAmount != null ? Number(req.maxDiscountAmount) : undefined,
    minOrderAmount: req.minOrderAmount != null ? Number(req.minOrderAmount) : 0,
    maxUsage: req.maxUsage ?? 999999,
    usedCount: 0,
    ngayBatDau: start,
    ngayKetThuc: end,
    isFirstTimeOnly: !!req.isFirstTimeOnly,
    isActive: true,
    categoryId: req.categoryId ?? undefined,
    brandId: req.brandId ?? undefined,
  });
  return getVoucherById(id);
}

export async function updateVoucher(id, req) {
  const v = await Voucher.findOne({ idVoucher: id });
  if (!v) throw new Error('Không tìm thấy voucher');
  if (req.tenVoucher != null) v.tenVoucher = req.tenVoucher;
  if (req.moTa != null) v.moTa = req.moTa;
  if (req.voucherType != null) {
    v.voucherType = req.voucherType;
    validateDiscountValues(
      v.voucherType,
      req.discountPercentage ?? v.discountPercentage,
      req.discountValue ?? v.discountValue
    );
  }
  if (req.discountValue != null) v.discountValue = Number(req.discountValue);
  if (req.discountPercentage != null) v.discountPercentage = req.discountPercentage;
  if (req.maxDiscountAmount != null) v.maxDiscountAmount = Number(req.maxDiscountAmount);
  if (req.minOrderAmount != null) v.minOrderAmount = Number(req.minOrderAmount);
  if (req.maxUsage != null) v.maxUsage = req.maxUsage;
  if (req.ngayBatDau != null) v.ngayBatDau = new Date(req.ngayBatDau);
  if (req.ngayKetThuc != null) v.ngayKetThuc = new Date(req.ngayKetThuc);
  if (v.ngayKetThuc < v.ngayBatDau) throw new Error('Ngày kết thúc phải sau ngày bắt đầu');
  if (req.isFirstTimeOnly != null) v.isFirstTimeOnly = req.isFirstTimeOnly;
  if (req.isActive != null) v.isActive = req.isActive;
  if (req.categoryId != null) {
    if (!(await Category.findOne({ idCategory: req.categoryId }))) {
      throw new Error('Không tìm thấy danh mục');
    }
    v.categoryId = req.categoryId;
  }
  if (req.brandId != null) {
    if (!(await Brand.findOne({ idBrand: req.brandId }))) {
      throw new Error('Không tìm thấy thương hiệu');
    }
    v.brandId = req.brandId;
  }
  await v.save();
  return getVoucherById(id);
}

export async function toggleVoucherActive(id) {
  const v = await Voucher.findOne({ idVoucher: id });
  if (!v) throw new Error('Không tìm thấy voucher');
  v.isActive = !v.isActive;
  await v.save();
}

export async function deleteVoucher(id) {
  const v = await Voucher.findOne({ idVoucher: id });
  if (!v) throw new Error('Không tìm thấy voucher');
  if (v.usedCount > 0) {
    throw new Error('Không thể xóa voucher đã được sử dụng. Hãy vô hiệu hóa thay vì xóa.');
  }
  await Voucher.deleteOne({ idVoucher: id });
}
