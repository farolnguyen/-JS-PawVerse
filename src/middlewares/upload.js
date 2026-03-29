import multer from 'multer';
import path from 'path';
import fs from 'fs';

const dirs = {
  avatars: 'uploads/avatars',
  pets: 'uploads/pets',
  imports: 'uploads/imports',
};

Object.values(dirs).forEach((d) => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

const storage = (sub) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, sub),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '') || '';
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
    },
  });

export const uploadAvatar = multer({
  storage: storage(dirs.avatars),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadPetAvatar = multer({
  storage: storage(dirs.pets),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadExcel = multer({
  storage: storage(dirs.imports),
  limits: { fileSize: 3 * 1024 * 1024 },
});

export function validateImageFile(file) {
  const okMime = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!file) throw new Error('File required');
  if (!okMime.includes(file.mimetype)) {
    throw new Error('Chỉ chấp nhận ảnh JPEG, PNG, WEBP hoặc GIF');
  }
}
