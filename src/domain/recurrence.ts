import type { Bill } from '../types';

export function addMonths(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(y, m - 1 + n + 1, 0).getDate();
  const dt = new Date(y, m - 1 + n, Math.min(d, last));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/** Create one successor per series and due date, with a distinct reference. */
export function nextRecurringBill(bill: Bill, bills: Bill[]): Omit<Bill, 'id' | 'createdAt'> | null {
  if (bill.recurring !== 'monthly') return null;
  const dueDate = addMonths(bill.dueDate, 1);
  const recurringSeriesId = bill.recurringSeriesId ?? bill.id;
  if (bills.some(b => b.recurringSeriesId === recurringSeriesId && b.dueDate === dueDate)) return null;
  const recurringBaseNo = bill.recurringBaseNo ?? bill.billNo;
  const base = `${recurringBaseNo}-${dueDate.slice(0, 7).replace('-', '')}`;
  let billNo = base;
  let suffix = 2;
  while (bills.some(b => b.billNo.trim().toLowerCase() === billNo.toLowerCase())) billNo = `${base}-${suffix++}`;
  const { id: _id, createdAt: _createdAt, ...rest } = bill;
  return { ...rest, billNo, recurringSeriesId, recurringBaseNo, issueDate: addMonths(bill.issueDate, 1), dueDate, payments: [], isDraft: false };
}
