import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    imageUrl: String,
    isThumbnail: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    idProduct: { type: Number, required: true, unique: true },
    tenProduct: { type: String, required: true },
    moTa: String,
    categoryId: { type: Number, required: true },
    brandId: { type: Number, required: true },
    giaBan: { type: Number, required: true },
    giaGoc: Number,
    giaKhuyenMai: Number,
    soLuongTonKho: { type: Number, default: 0 },
    soLuongDaBan: { type: Number, default: 0 },
    trongLuong: String,
    mauSac: String,
    xuatXu: String,
    ngaySanXuat: Date,
    hanSuDung: Date,
    isFeatured: { type: Boolean, default: false },
    isEnabled: { type: Boolean, default: true },
    soLanXem: { type: Number, default: 0 },
    avgRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    productImages: [productImageSchema],
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'products' }
);

export default mongoose.model('Product', productSchema);
