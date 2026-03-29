import ServiceBooking from '../models/ServiceBooking.js';
import User from '../models/User.js';
import PetProfile from '../models/PetProfile.js';
import { nextSeq } from '../utils/sequence.js';
import { toIso } from '../utils/dates.js';
import * as email from './emailService.js';

/** Optional request field: omit / null / '' = no pet; otherwise must be a positive integer idPet. */
function parseOptionalPetId(raw) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'string' && !String(raw).trim()) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) {
    throw new Error('petId không hợp lệ');
  }
  return n;
}

function toDTO(b) {
  return {
    idBooking: b.idBooking,
    userId: b.userId,
    hoTen: b.hoTen,
    soDienThoai: b.soDienThoai,
    email: b.email,
    serviceType: b.serviceType,
    ngayGioDat: b.ngayGioDat ? toIso(b.ngayGioDat) : null,
    location: b.location,
    diaChi: b.diaChi,
    ghiChu: b.ghiChu,
    /** API field: backed by stored petIdSnapshot only (no live ref to pet_profiles). */
    petId: b.petIdSnapshot ?? null,
    petName: b.petName ?? null,
    bookingStatus: b.bookingStatus,
    contactFailCount: b.contactFailCount,
    giaDichVu: b.giaDichVu ?? null,
    paymentStatus: b.paymentStatus,
    isVerified: b.isVerified,
    ngayTao: b.ngayTao ? toIso(b.ngayTao) : null,
  };
}

export async function createBooking(userId, req) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  let serviceType = req.serviceType;
  if (!['PET_HOTEL', 'SPA_GROOMING', 'HOME_SERVICE'].includes(serviceType)) {
    throw new Error(`Loại dịch vụ không hợp lệ: ${serviceType}`);
  }
  if (serviceType === 'HOME_SERVICE' && (!req.diaChi || !String(req.diaChi).trim())) {
    throw new Error('Dịch vụ tận nhà yêu cầu nhập địa chỉ');
  }
  const petIdRequested = parseOptionalPetId(req.petId);
  let petName = null;
  let petIdSnapshot = null;
  if (petIdRequested != null) {
    const pet = await PetProfile.findOne({ idPet: petIdRequested });
    if (!pet) throw new Error('Không tìm thấy thú cưng');
    if (pet.userId !== userId) throw new Error('Thú cưng không thuộc về bạn');
    petIdSnapshot = pet.idPet;
    petName = pet.tenPet ?? null;
  }
  const id = await nextSeq('booking');
  const b = await ServiceBooking.create({
    idBooking: id,
    userId,
    hoTen: req.hoTen,
    soDienThoai: req.soDienThoai,
    email: req.email,
    serviceType,
    ngayGioDat: new Date(req.ngayGioDat),
    location: req.location,
    diaChi: req.diaChi,
    ghiChu: req.ghiChu,
    petIdSnapshot,
    petName,
    bookingStatus: 'PENDING',
    paymentStatus: 'UNPAID',
    isVerified: false,
  });
  try {
    const dateStr = new Date(req.ngayGioDat).toLocaleString('vi-VN');
    await email.sendBookingConfirmation(
      req.email,
      req.hoTen,
      serviceType,
      req.ghiChu || 'N/A',
      dateStr,
      req.location
    );
  } catch {
    /* ignore */
  }
  return toDTO(b.toObject());
}

export async function getMyBookings(userId) {
  const list = await ServiceBooking.find({ userId }).sort({ ngayTao: -1 }).lean();
  return list.map((x) => toDTO(x));
}

export async function cancelBooking(userId, bookingId) {
  const b = await ServiceBooking.findOne({ idBooking: bookingId });
  if (!b) throw new Error('Không tìm thấy booking');
  if (b.userId !== userId) throw new Error('Bạn không có quyền hủy booking này');
  if (['COMPLETED', 'CANCELLED', 'CONTACT_SUCCESS'].includes(b.bookingStatus)) {
    throw new Error('Không thể hủy booking ở trạng thái này');
  }
  b.bookingStatus = 'CANCELLED';
  await b.save();
  return toDTO(b.toObject());
}

export async function getBookingById(bookingId) {
  const b = await ServiceBooking.findOne({ idBooking: bookingId }).lean();
  if (!b) throw new Error(`Không tìm thấy booking với id=${bookingId}`);
  return toDTO(b);
}

export async function getAllBookings(status, serviceType, search) {
  let list = await ServiceBooking.find().sort({ ngayTao: -1 }).lean();
  if (status?.trim()) {
    list = list.filter((b) => b.bookingStatus === status);
  }
  if (serviceType?.trim()) {
    list = list.filter((b) => b.serviceType === serviceType);
  }
  if (search?.trim()) {
    const s = search.toLowerCase();
    list = list.filter(
      (b) =>
        b.hoTen?.toLowerCase().includes(s) ||
        b.email?.toLowerCase().includes(s) ||
        String(b.idBooking).includes(s)
    );
  }
  return list.map((x) => toDTO(x));
}

export async function updateBookingStatus(bookingId, newStatus) {
  const b = await ServiceBooking.findOne({ idBooking: bookingId });
  if (!b) throw new Error('Không tìm thấy booking');
  b.bookingStatus = newStatus;
  await b.save();
  return toDTO(b.toObject());
}

export async function getBookingStats() {
  const all = await ServiceBooking.find().lean();
  const byStatus = {};
  for (const b of all) {
    byStatus[b.bookingStatus] = (byStatus[b.bookingStatus] || 0) + 1;
  }
  return { total: all.length, byStatus };
}
