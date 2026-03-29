import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    orderItemId: { type: Number, required: true },
    productId: { type: Number, default: null },
    tenProduct: String,
    hinhAnh: String,
    donGia: Number,
    soLuong: Number,
    thanhTien: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    idOrder: { type: Number, required: true, unique: true },
    userId: { type: Number, required: true, index: true },
    maOrder: { type: String, unique: true, sparse: true },
    tenKhachHang: String,
    hoTen: String,
    email: String,
    soDienThoai: String,
    diaChiGiaoHang: String,
    phuongXa: String,
    quanHuyen: String,
    tinhThanhPho: String,
    idVoucher: Number,
    maVoucherSnapshot: String,
    phiVanChuyen: Number,
    tongTienSanPham: Number,
    tongTien: Number,
    tienGiamGia: Number,
    tongTienCuoiCung: Number,
    trangThaiOrder: String,
    phuongThucThanhToan: String,
    trangThaiThanhToan: String,
    ngayDatHang: Date,
    ngayGiaoHangThucTe: Date,
    trackingNumber: String,
    ngayGiaoHangDuKien: Date,
    ngayHuy: Date,
    ghiChu: String,
    orderItems: [orderItemSchema],
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'orders' }
);

export default mongoose.model('Order', orderSchema);
