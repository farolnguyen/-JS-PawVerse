import Counter from '../models/Counter.js';

export async function nextSeq(name) {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return doc.seq;
}

export async function seedCounterIfNeeded(name, minValue) {
  const existing = await Counter.findById(name);
  if (!existing) {
    await Counter.create({ _id: name, seq: minValue });
    return;
  }
  if (existing.seq < minValue) {
    existing.seq = minValue;
    await existing.save();
  }
}
