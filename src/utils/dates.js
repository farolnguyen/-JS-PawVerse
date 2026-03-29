export function toIso(d) {
  if (!d) return null;
  if (d instanceof Date) return d.toISOString().replace(/\.\d{3}Z$/, '');
  return d;
}

export function parseIso(s) {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}
