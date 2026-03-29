import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    idReview: { type: Number, required: true, unique: true },
    userId: { type: Number, required: true, index: true },
    productId: { type: Number, required: true, index: true },
    orderId: { type: Number, required: true },
    rating: { type: Number, required: true },
    comment: String,
    isVerifiedPurchase: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    contentWarningLevel: { type: String, default: 'NONE' },
    isHidden: { type: Boolean, default: false },
    editCount: { type: Number, default: 0 },
    staffReply: String,
    staffReplyUserId: Number,
    staffReplyDate: Date,
    ngayTao: { type: Date, default: Date.now },
    ngayCapNhat: { type: Date, default: Date.now },
  },
  { collection: 'reviews' }
);

reviewSchema.index({ userId: 1, productId: 1, orderId: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
