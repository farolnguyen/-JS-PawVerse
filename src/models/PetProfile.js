import mongoose from 'mongoose';

const petProfileSchema = new mongoose.Schema(
  {
    idPet: { type: Number, required: true, unique: true },
    userId: { type: Number, required: true, index: true },
    tenPet: String,
    loaiPet: String,
    giong: String,
    tuoi: Number,
    gioiTinh: String,
    canNang: Number,
    anhPet: String,
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'pet_profiles' }
);

export default mongoose.model('PetProfile', petProfileSchema);
