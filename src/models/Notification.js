import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    idNotification: { type: Number, required: true, unique: true },
    userId: { type: Number, required: true, index: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    content: { type: String, required: true },
    notificationType: { type: String, required: true },
    isSent: { type: Boolean, default: false },
    isRead: { type: Boolean, default: false },
    sentAt: Date,
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'notifications' }
);

export default mongoose.model('Notification', notificationSchema);
