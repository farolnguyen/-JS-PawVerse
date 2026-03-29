import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    idLog: { type: Number, required: true, unique: true },
    userId: { type: Number, index: true },
    action: { type: String, required: true },
    entityType: String,
    entityId: Number,
    oldValue: String,
    newValue: String,
    timestamp: { type: Date, default: Date.now },
  },
  { collection: 'activity_logs' }
);

export default mongoose.model('ActivityLog', activityLogSchema);
