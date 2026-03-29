import mongoose from 'mongoose';

const brandSchema = new mongoose.Schema(
  {
    idBrand: { type: Number, required: true, unique: true },
    tenBrand: { type: String, required: true },
    moTa: String,
    logo: String,
    trangThai: { type: String, default: 'Hoạt động' },
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'brands' }
);

export default mongoose.model('Brand', brandSchema);
