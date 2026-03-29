import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { nextSeq } from '../utils/sequence.js';
import { springPage } from '../utils/page.js';
import { toIso } from '../utils/dates.js';

export async function createNotification(userId, subject, content, notificationType) {
  const user = await User.findOne({ idUser: userId });
  if (!user) return;
  await Notification.create({
    idNotification: await nextSeq('notification'),
    userId,
    email: user.email,
    subject,
    content,
    notificationType,
    isSent: true,
    isRead: false,
    sentAt: new Date(),
  });
}

export async function getUserNotifications(userId, page, size) {
  const skip = page * size;
  const [rows, total] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(size)
      .lean(),
    Notification.countDocuments({ userId }),
  ]);
  const content = rows.map((n) => ({
    idNotification: n.idNotification,
    subject: n.subject,
    content: n.content,
    notificationType: n.notificationType,
    isRead: n.isRead,
    createdAt: n.createdAt ? toIso(n.createdAt) : null,
  }));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getUnreadCount(userId) {
  return Notification.countDocuments({ userId, isRead: false });
}

export async function markAllAsRead(userId) {
  await Notification.updateMany({ userId }, { $set: { isRead: true } });
}

export async function markAsRead(id, userId) {
  await Notification.updateOne({ idNotification: id, userId }, { $set: { isRead: true } });
}
