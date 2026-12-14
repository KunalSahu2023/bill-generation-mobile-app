const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const money = (n: number) => inr.format(n);

const pad = (n: number) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' -> Date at LOCAL midnight (new Date('2026-12-04') would be UTC midnight). */
const parseLocal = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Date n days from today as 'YYYY-MM-DD' (local time) — used for default dates.
 *  Don't use toISOString() here: it is UTC, so in India it gives yesterday's date before 5:30 AM. */
export const daysFromNow = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const daysUntil = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parseLocal(iso).getTime() - today.getTime()) / 86400000);
};

export const shortDate = (iso: string) =>
  parseLocal(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
