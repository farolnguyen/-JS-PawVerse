import mongoose from 'mongoose';

const voucherSchema = new mongoose.Schema(
  {
    idVoucher: { type: Number, required: true, unique: true },
    maVoucher: { type: String, required: true, unique: true },
    tenVoucher: { type: String, required: true },
    moTa: String,
    voucherType: { type: String, enum: ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'], required: true },
    discountValue: Number,
    discountPercentage: Number,
    maxDiscountAmount: Number,
    minOrderAmount: { type: Number, default: 0 },
    maxUsage: { type: Number, default: 999999 },
    usedCount: { type: Number, default: 0 },
    ngayBatDau: Date,
    ngayKetThuc: Date,
    isFirstTimeOnly: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    categoryId: Number,
    brandId: Number,
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'vouchers' }
);

export default mongoose.model('Voucher', voucherSchema);
