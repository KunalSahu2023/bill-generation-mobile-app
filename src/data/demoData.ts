/**
 * SAMPLE DATA — used ONLY by the demo build (APP_VARIANT=demo) when the tester taps
 * "Explore with sample data". Production builds never load this.
 * Dates are relative to today so the demo always looks current.
 */
import { Advance, Bill, Contact, Note } from '../types';
import { daysFromNow } from '../utils/format';

export const bills: Bill[] = [
  {
    id: '41', billNo: 'INV-2026-0041', direction: 'receivable', contactName: 'Sharma Traders',
    issueDate: daysFromNow(-8), dueDate: daysFromNow(2), taxPercent: 18, discount: 0,
    items: [
      { id: 'a', description: 'Cement bags (50 kg)', qty: 50, rate: 420 },
      { id: 'b', description: 'Sand (per tonne)', qty: 4, rate: 1500 },
    ],
    payments: [{ id: 'p1', amount: 10000, method: 'UPI', paidOn: daysFromNow(-4), reference: '4471' }],
  },
  {
    id: '38', billNo: 'INV-2026-0038', direction: 'receivable', contactName: 'Gupta & Sons',
    issueDate: daysFromNow(-30), dueDate: daysFromNow(-7), taxPercent: 0, discount: 0,
    items: [{ id: 'a', description: 'Steel sheets', qty: 10, rate: 1500 }], payments: [],
  },
  {
    id: 'r1', billNo: 'RENT-DEC', direction: 'payable', contactName: 'Office Rent',
    issueDate: daysFromNow(-25), dueDate: daysFromNow(3), taxPercent: 0, discount: 0,
    recurring: 'monthly', items: [{ id: 'a', description: 'Monthly rent', qty: 1, rate: 18000 }], payments: [],
  },
  {
    id: '44', billNo: 'INV-2026-0044', direction: 'receivable', contactName: 'Verma Electricals',
    issueDate: daysFromNow(-2), dueDate: daysFromNow(6), taxPercent: 0, discount: 0,
    items: [{ id: 'a', description: 'Wiring work', qty: 1, rate: 12500 }], payments: [],
  },
  {
    id: '33', billNo: 'INV-2026-0033', direction: 'receivable', contactName: 'Mehta Stores',
    issueDate: daysFromNow(-20), dueDate: daysFromNow(-10), taxPercent: 0, discount: 0,
    items: [{ id: 'a', description: 'Paint buckets', qty: 10, rate: 1850 }],
    payments: [{ id: 'p1', amount: 18500, method: 'Bank', paidOn: daysFromNow(-12), reference: 'NEFT 8812' }],
  },
  {
    id: 'e1', billNo: 'ELEC-NOV', direction: 'payable', contactName: 'Electricity bill',
    issueDate: daysFromNow(-15), dueDate: daysFromNow(-2), taxPercent: 0, discount: 0,
    items: [{ id: 'a', description: 'Shop electricity – Nov', qty: 1, rate: 8000 }], payments: [],
  },
  {
    id: '45', billNo: 'INV-2026-0045', direction: 'receivable', contactName: 'Singh Agro',
    issueDate: daysFromNow(0), dueDate: daysFromNow(14), taxPercent: 18, discount: 0, isDraft: true,
    items: [{ id: 'a', description: 'Fertiliser bags', qty: 20, rate: 650 }], payments: [],
  },
  // Older, fully paid bills so the dashboard chart has 6 months of history
  ...[150, 120, 90, 60, 35].map((ago, i): Bill => {
    const names = ['Mehta Stores', 'Sharma Traders', 'Verma Electricals', 'Gupta & Sons', 'Mehta Stores'];
    const amounts = [26000, 34000, 41000, 30000, 22000];
    return {
      id: `h${i}`, billNo: `INV-2026-00${20 + i}`, direction: 'receivable', contactName: names[i],
      issueDate: daysFromNow(-ago), dueDate: daysFromNow(-ago + 15), taxPercent: 0, discount: 0,
      items: [{ id: 'a', description: 'Building material', qty: 1, rate: amounts[i] }],
      payments: [{ id: 'p1', amount: amounts[i], method: i % 2 ? 'Bank' : 'UPI', paidOn: daysFromNow(-ago + 12) }],
    };
  }),
];

export const advances: Advance[] = [
  { id: 'ad1', contactName: 'Sharma Traders', amount: 5000, receivedOn: daysFromNow(-14) },
  { id: 'ad2', contactName: 'Singh Agro', amount: 8000, receivedOn: daysFromNow(-4) },
];

export const notes:
Note[] = [
  {
    id: 'n1', title: 'Meeting – Sharma Traders', pinned: false, billId: '41', tags: ['follow-up'],
    updatedAt: daysFromNow(0),
    body: '## Discussion\n- Agreed to clear the **balance before the due date**\n- Prefers _UPI_ payments\n\n## Next order\nExpected in **January** — about 80 cement bags.',
    checklist: [
      { text: 'Send revised bill PDF on WhatsApp', done: true },
      { text: 'Apply ₹5,000 advance to this bill', done: false },
      { text: 'Call if unpaid one day before', done: false },
    ],
  },
  {
    id: 'n2', title: 'GST filing checklist', pinned: true, tags: ['gst', 'monthly'],
    updatedAt: daysFromNow(-2),
    body: 'Returns for **November**. Keep all sales and purchase bills ready.\n\n1. GSTR-1 by the **11th**\n2. GSTR-3B by the **20th**',
    checklist: [
      { text: 'Export sales bills', done: true },
      { text: 'Collect purchase invoices', done: true },
      { text: 'Match with bank statement', done: true },
      { text: 'File GSTR-1', done: false },
      { text: 'File GSTR-3B and pay tax', done: false },
    ],
  },
  {
    id: 'n3', title: 'Rate list – Dec', pinned: true, tags: ['suppliers'],
    updatedAt: daysFromNow(-1),
    body: '# Supplier rates\n- Cement (50 kg): **₹420**\n- Sand (per tonne): **₹1,500**\n- TMT steel rod: **₹850**\n- Paint bucket (20 L): **₹1,850**\n\n_Rates valid till 31 Dec._',
  },
];

export const contacts: Contact[] = [
  { id: 'c1', name: 'Sharma Traders', type: 'customer', phone: '98100 11223', address: 'Sector 14, Gurugram' },
  { id: 'c2', name: 'Gupta & Sons', type: 'customer', phone: '98110 44556' },
  { id: 'c3', name: 'Verma Electricals', type: 'customer', phone: '98990 77889' },
  { id: 'c4', name: 'Mehta Stores', type: 'customer' },
  { id: 'c5', name: 'Singh Agro', type: 'customer', phone: '97180 22334' },
  { id: 'c6', name: 'Office Rent', type: 'vendor' },
  { id: 'c7', name: 'Electricity bill', type: 'vendor' },
];
