import mongoose from 'mongoose';

const wishlistSchema = new mongoose.Schema(
  {
    idWishlist: { type: Number, required: true, unique: true },
    userId: { type: Number, required: true, index: true },
    productId: { type: Number, required: true, index: true },
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'wishlists' }
);

wishlistSchema.index({ userId: 1, productId: 1 }, { unique: true });

export default mongoose.model('Wishlist', wishlistSchema);
