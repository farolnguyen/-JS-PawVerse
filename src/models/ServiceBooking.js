import mongoose from 'mongoose';

const serviceBookingSchema = new mongoose.Schema(
  {
    idBooking: { type: Number, required: true, unique: true },
    userId: { type: Number, index: true },
    hoTen: String,
    soDienThoai: String,
    email: String,
    serviceType: String,
    ngayGioDat: Date,
    location: String,
    diaChi: String,
    ghiChu: String,
    petIdSnapshot: Number,
    petName: String,
    bookingStatus: { type: String, default: 'PENDING' },
    contactFailCount: { type: Number, default: 0 },
    giaDichVu: Number,
    paymentStatus: { type: String, default: 'UNPAID' },
    verificationToken: String,
    isVerified: { type: Boolean, default: false },
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'service_bookings' }
);

export default mongoose.model('ServiceBooking', serviceBookingSchema);
