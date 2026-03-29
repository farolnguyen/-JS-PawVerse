import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    cartItemId: { type: Number, required: true },
    productId: { type: Number, required: true },
    soLuong: { type: Number, required: true },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    idCart: { type: Number, required: true, unique: true },
    userId: { type: Number, required: true, unique: true },
    items: [cartItemSchema],
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'carts' }
);

export default mongoose.model('Cart', cartSchema);
