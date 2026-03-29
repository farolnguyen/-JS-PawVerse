import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { nextSeq } from '../utils/sequence.js';
import { springPage } from '../utils/page.js';
import { toIso } from '../utils/dates.js';

export async function logActivity(userId, action, entityType, entityId, oldValue, newValue) {
  try {
    await ActivityLog.create({
      idLog: await nextSeq('activityLog'),
      userId,
      action,
      entityType,
      entityId,
      oldValue: oldValue != null ? String(oldValue) : null,
      newValue: newValue != null ? String(newValue) : null,
      timestamp: new Date(),
    });
  } catch (e) {
    console.warn('activity log failed', e.message);
  }
}

async function toDTO(row) {
  const u = row.userId ? await User.findOne({ idUser: row.userId }).lean() : null;
  return {
    idLog: row.idLog,
    userId: row.userId,
    username: u?.username ?? null,
    userFullName: u?.fullName ?? null,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    oldValue: row.oldValue,
    newValue: row.newValue,
    timestamp: row.timestamp ? toIso(row.timestamp) : null,
  };
}

export async function getAllLogs(pageable) {
  const { page, size } = pageable;
  const skip = page * size;
  const [rows, total] = await Promise.all([
    ActivityLog.find().sort({ timestamp: -1 }).skip(skip).limit(size).lean(),
    ActivityLog.countDocuments(),
  ]);
  const content = await Promise.all(rows.map(toDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getLogsByAction(action, pageable) {
  const { page, size } = pageable;
  const skip = page * size;
  const [rows, total] = await Promise.all([
    ActivityLog.find({ action })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(size)
      .lean(),
    ActivityLog.countDocuments({ action }),
  ]);
  const content = await Promise.all(rows.map(toDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getLogsByUser(userId, pageable) {
  const { page, size } = pageable;
  const skip = page * size;
  const [rows, total] = await Promise.all([
    ActivityLog.find({ userId })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(size)
      .lean(),
    ActivityLog.countDocuments({ userId }),
  ]);
  const content = await Promise.all(rows.map(toDTO));
  return springPage(content, { number: page, size, totalElements: total });
}

export async function getLogsByEntityType(entityType, pageable) {
  const { page, size } = pageable;
  const skip = page * size;
  const [rows, total] = await Promise.all([
    ActivityLog.find({ entityType })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(size)
      .lean(),
    ActivityLog.countDocuments({ entityType }),
  ]);
  const content = await Promise.all(rows.map(toDTO));
  return springPage(content, { number: page, size, totalElements: total });
}
