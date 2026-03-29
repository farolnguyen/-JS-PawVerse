import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { springPage } from '../utils/page.js';
import { toIso } from '../utils/dates.js';

const UPLOAD_DIR = 'uploads/avatars/';

function isFirstAdmin(user, allAdminsSorted) {
  if (user.roleName !== 'ADMIN') return false;
  return allAdminsSorted.length > 0 && allAdminsSorted[0].idUser === user.idUser;
}

async function firstAdminCheck(user) {
  const admins = await User.find({ roleName: 'ADMIN' }).sort({ idUser: 1 }).lean();
  return isFirstAdmin(user, admins);
}

export function mapUserToDTO(user, adminsSorted = null) {
  let first = false;
  if (adminsSorted) first = isFirstAdmin(user, adminsSorted);
  return {
    idUser: user.idUser,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    soDienThoai: user.soDienThoai ?? null,
    diaChi: user.diaChi ?? null,
    phuongXa: user.phuongXa ?? null,
    quanHuyen: user.quanHuyen ?? null,
    tinhThanhPho: user.tinhThanhPho ?? null,
    ngaySinh: user.ngaySinh ? toIso(user.ngaySinh).slice(0, 10) : null,
    gioiTinh: user.gioiTinh ?? null,
    avatar: user.avatar ?? null,
    roleName: user.roleName,
    isLocked: user.isLocked,
    lockTimeHours: user.lockTimeHours ?? null,
    lockedUntil: user.lockedUntil ? toIso(user.lockedUntil) : null,
    failedLoginAttempts: user.failedLoginAttempts ?? 0,
    emailVerified: user.emailVerified,
    oauthProvider: user.oauthProvider ?? null,
    createdAt: user.ngayTao ? toIso(user.ngayTao) : null,
    updatedAt: user.ngayCapNhat ? toIso(user.ngayCapNhat) : null,
    isFirstAdmin: first,
  };
}

export async function getUserProfile(userId) {
  const user = await User.findOne({ idUser: userId }).lean();
  if (!user) throw new Error('Không tìm thấy người dùng');
  const admins = await User.find({ roleName: 'ADMIN' }).sort({ idUser: 1 }).lean();
  return mapUserToDTO(user, admins);
}

export async function updateProfile(userId, body) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (body.email && body.email !== user.email) {
    if (await User.findOne({ email: body.email })) throw new Error('Email đã được sử dụng');
    user.email = body.email;
  }
  const fields = ['fullName', 'soDienThoai', 'diaChi', 'phuongXa', 'quanHuyen', 'tinhThanhPho', 'gioiTinh'];
  for (const f of fields) {
    if (body[f] != null) user[f] = body[f];
  }
  if (body.ngaySinh != null) user.ngaySinh = new Date(body.ngaySinh);
  await user.save();
  const admins = await User.find({ roleName: 'ADMIN' }).sort({ idUser: 1 }).lean();
  return mapUserToDTO(user.toObject(), admins);
}

export async function changePassword(userId, body) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (!user.passwordHash) throw new Error('Không thể đổi mật khẩu cho tài khoản OAuth');
  const ok = await bcrypt.compare(body.currentPassword, user.passwordHash);
  if (!ok) throw new Error('Mật khẩu hiện tại không đúng');
  if (body.newPassword !== body.confirmPassword) throw new Error('Mật khẩu xác nhận không khớp');
  user.passwordHash = await bcrypt.hash(body.newPassword, 10);
  await user.save();
}

export async function uploadAvatar(userId, file) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  const url = `/uploads/avatars/${file.filename}`;
  if (user.avatar) {
    try {
      const fn = user.avatar.split('/').pop();
      const fp = path.join(UPLOAD_DIR, fn);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    } catch { /* ignore */ }
  }
  user.avatar = url;
  await user.save();
  return url;
}

export async function deleteAvatar(userId) {
  const user = await User.findOne({ idUser: userId });
  if (!user?.avatar) return;
  try {
    const fn = user.avatar.split('/').pop();
    const fp = path.join(UPLOAD_DIR, fn);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch { /* ignore */ }
  user.avatar = null;
  await user.save();
}

export async function getAllUsers(search, role, status, page, size) {
  const q = {};
  if (search?.trim()) {
    const rx = new RegExp(search.trim(), 'i');
    q.$or = [{ username: rx }, { email: rx }, { fullName: rx }];
  }
  if (role?.trim()) q.roleName = role.trim().toUpperCase();
  if (status?.trim()) {
    q.isLocked = status.toLowerCase() === 'locked';
  }
  const skip = page * size;
  const [items, total] = await Promise.all([
    User.find(q).sort({ idUser: -1 }).skip(skip).limit(size).lean(),
    User.countDocuments(q),
  ]);
  const admins = await User.find({ roleName: 'ADMIN' }).sort({ idUser: 1 }).lean();
  const content = items.map((u) => mapUserToDTO(u, admins));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function updateUserRole(userId, roleName) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (await firstAdminCheck(user)) throw new Error('Không thể thay đổi vai trò của Admin đầu tiên');
  if (!['USER', 'ADMIN', 'STAFF'].includes(roleName)) {
    throw new Error(`Không tìm thấy vai trò: ${roleName}`);
  }
  user.roleName = roleName;
  await user.save();
  const admins = await User.find({ roleName: 'ADMIN' }).sort({ idUser: 1 }).lean();
  return mapUserToDTO(user.toObject(), admins);
}

export async function lockUser(userId, request) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (await firstAdminCheck(user)) throw new Error('Không thể khóa tài khoản Admin đầu tiên');
  user.isLocked = true;
  let hours = request?.lockTimeHours;
  if (hours == null || hours <= 0) hours = 999;
  user.lockTimeHours = hours;
  if (hours === 999) {
    user.lockedUntil = null;
  } else {
    user.lockedUntil = new Date(Date.now() + hours * 3600000);
  }
  user.refreshToken = null;
  user.refreshTokenExpiry = null;
  await user.save();
}

export async function unlockUser(userId) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  user.isLocked = false;
  user.lockTimeHours = null;
  user.lockedUntil = null;
  user.failedLoginAttempts = 0;
  await user.save();
}

export async function toggleUserStatus(userId) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (await firstAdminCheck(user)) throw new Error('Không thể thay đổi trạng thái Admin đầu tiên');
  if (user.isLocked) {
    await unlockUser(userId);
  } else {
    await lockUser(userId, { lockTimeHours: 999 });
  }
}

export async function getUserStats() {
  return {
    totalUsers: await User.countDocuments(),
    totalAdmins: await User.countDocuments({ roleName: 'ADMIN' }),
    totalStaff: await User.countDocuments({ roleName: 'STAFF' }),
    totalCustomers: await User.countDocuments({ roleName: 'USER' }),
    lockedUsers: await User.countDocuments({ isLocked: true }),
  };
}

export async function deleteUser(userId) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (user.avatar) {
    try {
      const fn = user.avatar.split('/').pop();
      const fp = path.join(UPLOAD_DIR, fn);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    } catch { /* ignore */ }
  }
  await User.deleteOne({ idUser: userId });
}
