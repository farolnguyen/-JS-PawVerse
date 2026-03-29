import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    idUser: { type: Number, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, default: '' },
    fullName: { type: String, required: true },
    soDienThoai: String,
    diaChi: String,
    phuongXa: String,
    quanHuyen: String,
    tinhThanhPho: String,
    ngaySinh: Date,
    gioiTinh: String,
    avatar: String,
    roleName: { type: String, required: true, enum: ['USER', 'ADMIN', 'STAFF'] },
    isLocked: { type: Boolean, default: false },
    lockTimeHours: Number,
    lockedUntil: Date,
    failedLoginAttempts: { type: Number, default: 0 },
    emailVerified: { type: Boolean, default: false },
    oauthProvider: String,
    oauthProviderId: String,
    refreshToken: String,
    refreshTokenExpiry: Date,
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'users' }
);

userSchema.pre('save', function preSave(next) {
  this.ngayCapNhat = new Date();
  next();
});

export default mongoose.model('User', userSchema);
