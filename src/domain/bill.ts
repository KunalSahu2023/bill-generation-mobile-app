import { Bill, BillStatus, Advance } from '../types';
import { daysUntil } from '../utils/format';

export const subTotal = (b: Bill) => b.items.reduce((acc, item) => acc + item.qty * item.rate, 0);

export const tax = (b: Bill) => Math.round((subTotal(b) * b.taxPercent) / 100);
export const total = (b: Bill) => subTotal(b) + tax(b) - b.discount;
export const paid = (b: Bill) => b.payments.reduce((acc, p) => acc + p.amount, 0);
export const balance = (b: Bill) => total(b) - paid(b);

export function getStatus(b: Bill): BillStatus {
    if (b.isDraft) return 'draft';
    if (paid(b) >= total(b)) return b.direction === 'receivable' ? 'received' : 'paid';
    if (daysUntil(b.dueDate) < 0) return 'overdue';
    if (paid(b) > 0) return 'partial';
    return b.direction === 'receivable' ? 'sent' : 'pending';
}

export function getSummary(bills: Bill[], advances: Advance[]) {
    const live = bills.filter(b => !b.isDraft);
    const rec = live.filter(b => b.direction === 'receivable');
    const pay = live.filter(b => b.direction === 'payable');
    const sum = (arr: Bill[], f: (b: Bill) => number) => arr.reduce((s, b) => s + f(b), 0);
    const overdue = live.filter(b => getStatus(b) === 'overdue');
    const pending = live.filter(b => ['sent', 'pending', 'partial'].includes(getStatus(b)));

    return {
        toReceive: sum(rec, balance),
        toPay: sum(pay, balance),
        sent: { amount: sum(rec, total), count: rec.length },
        received: { amount: sum(rec, paid), count: rec.filter(b => getStatus(b) === 'received').length },
        pending: { amount: sum(pending, balance), count: pending.length },
        overdue: { amount: sum(overdue, balance), count: overdue.length },
        advance: { amount: advances.reduce((s, a) => s + a.amount, 0), count: advances.length },
        drafts: bills.filter(b => b.isDraft).length,
    };
}

export const upcoming = (bills: Bill[], days = 7) =>
  bills
    .filter(b => !b.isDraft && balance(b) > 0)
    .filter(b => { const d = daysUntil(b.dueDate); return d >= 0 && d <= days; })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

/** Sent (billed) vs received per month for the last `months` months — receivable bills only. */
export function monthlyTotals(bills: Bill[], months = 6) {
  const now = new Date();
  const keys = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      m: d.toLocaleDateString('en-IN', { month: 'short' }),
      sent: 0,
      recv: 0,
    };
  });
  const byKey = Object.fromEntries(keys.map(k => [k.key, k]));
  for (const b of bills) {
    if (b.isDraft || b.direction !== 'receivable') continue;
    const k = byKey[b.issueDate.slice(0, 7)];
    if (k) k.sent += total(b);
    for (const p of b.payments) {
      const pk = byKey[p.paidOn.slice(0, 7)];
      if (pk) pk.recv += p.amount;
    }
  }
  return keys;
}

/** What a contact owes you (+) or you owe them (−), from unpaid non-draft bills. */
export function contactBalance(bills: Bill[], contactName: string) {
  return bills
    .filter(b => !b.isDraft && b.contactName === contactName)
    .reduce((s, b) => s + (b.direction === 'receivable' ? balance(b) : -balance(b)), 0);
}
