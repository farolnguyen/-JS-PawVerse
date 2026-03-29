import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    idCategory: { type: Number, required: true, unique: true },
    tenCategory: { type: String, required: true },
    moTa: String,
    hinhAnh: String,
    trangThai: { type: String, default: 'Hoạt động' },
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'categories' }
);

export default mongoose.model('Category', categorySchema);
