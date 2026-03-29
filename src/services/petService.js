import fs from 'fs';
import path from 'path';
import PetProfile from '../models/PetProfile.js';
import User from '../models/User.js';
import { nextSeq } from '../utils/sequence.js';
import { toIso } from '../utils/dates.js';

const PET_DIR = 'uploads/pets/';

function toDTO(p) {
  return {
    idPet: p.idPet,
    tenPet: p.tenPet,
    loaiPet: p.loaiPet,
    giong: p.giong,
    tuoi: p.tuoi,
    gioiTinh: p.gioiTinh,
    canNang: p.canNang,
    anhPet: p.anhPet,
    ngayTao: p.ngayTao ? toIso(p.ngayTao) : null,
    ngayCapNhat: p.ngayCapNhat ? toIso(p.ngayCapNhat) : null,
  };
}

export async function getMyPets(userId) {
  const list = await PetProfile.find({ userId }).sort({ idPet: -1 }).lean();
  return list.map(toDTO);
}

export async function getPetById(userId, petId) {
  const p = await PetProfile.findOne({ idPet: petId }).lean();
  if (!p) throw new Error('Không tìm thấy thú cưng');
  if (p.userId !== userId) throw new Error('Bạn không có quyền xem thú cưng này');
  return toDTO(p);
}

export async function createPet(userId, req) {
  const u = await User.findOne({ idUser: userId });
  if (!u) throw new Error('Không tìm thấy người dùng');
  const idPet = await nextSeq('pet');
  const p = await PetProfile.create({
    idPet,
    userId,
    tenPet: req.tenPet,
    loaiPet: req.loaiPet,
    giong: req.giong,
    tuoi: req.tuoi,
    gioiTinh: req.gioiTinh,
    canNang: req.canNang != null ? Number(req.canNang) : undefined,
    anhPet: req.anhPet,
  });
  return toDTO(p.toObject());
}

export async function updatePet(userId, petId, req) {
  const p = await PetProfile.findOne({ idPet: petId });
  if (!p) throw new Error('Không tìm thấy thú cưng');
  if (p.userId !== userId) throw new Error('Bạn không có quyền chỉnh sửa thú cưng này');
  p.tenPet = req.tenPet;
  p.loaiPet = req.loaiPet;
  p.giong = req.giong;
  p.tuoi = req.tuoi;
  p.gioiTinh = req.gioiTinh;
  if (req.canNang != null) p.canNang = Number(req.canNang);
  if (req.anhPet != null) p.anhPet = req.anhPet;
  await p.save();
  return toDTO(p.toObject());
}

export async function deletePet(userId, petId) {
  const p = await PetProfile.findOne({ idPet: petId });
  if (!p) throw new Error('Không tìm thấy thú cưng');
  if (p.userId !== userId) throw new Error('Bạn không có quyền xóa thú cưng này');
  if (p.anhPet) {
    try {
      const fn = p.anhPet.split('/').pop();
      const fp = path.join(PET_DIR, fn);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    } catch {
      /* ignore */
    }
  }
  await PetProfile.deleteOne({ idPet: petId });
}

export async function uploadPetAvatar(userId, petId, file) {
  const p = await PetProfile.findOne({ idPet: petId });
  if (!p) throw new Error('Không tìm thấy thú cưng');
  if (p.userId !== userId) throw new Error('Bạn không có quyền chỉnh sửa thú cưng này');
  const url = `/uploads/pets/${file.filename}`;
  if (p.anhPet) {
    try {
      const fn = p.anhPet.split('/').pop();
      const fp = path.join(PET_DIR, fn);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    } catch {
      /* ignore */
    }
  }
  p.anhPet = url;
  await p.save();
  return url;
}

export async function deletePetAvatar(userId, petId) {
  const p = await PetProfile.findOne({ idPet: petId });
  if (!p?.anhPet) return;
  if (p.userId !== userId) throw new Error('Bạn không có quyền chỉnh sửa thú cưng này');
  try {
    const fn = p.anhPet.split('/').pop();
    const fp = path.join(PET_DIR, fn);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch {
    /* ignore */
  }
  p.anhPet = null;
  await p.save();
}
