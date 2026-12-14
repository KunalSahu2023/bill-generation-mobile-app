import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { balance, getStatus, paid, subTotal, tax, total } from '@/domain/bill';
import { Bill, Contact, Settings } from '@/types';
import { money } from '@/utils/format';
import { IS_DEMO } from '@/config/variant';

const esc = (s: string | number | undefined) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const STATUS_LABEL: Record<string, string> = {
  draft: 'DRAFT', sent: 'UNPAID', pending: 'UNPAID', partial: 'PARTLY PAID',
  overdue: 'OVERDUE', received: 'PAID', paid: 'PAID',
};

/** The bill as a printable A4 HTML page. */
export function billHtml(b: Bill, s: Settings, contact?: Contact) {
  const status = getStatus(b);
  const rows = b.items.map((i, n) => `
    <tr>
      <td>${n + 1}</td>
      <td>${esc(i.description)}</td>
      <td class="r">${esc(i.qty)}</td>
      <td class="r">${esc(money(i.rate))}</td>
      <td class="r">${esc(money(i.qty * i.rate))}</td>
    </tr>`).join('');
  const payments = b.payments.map(p => `
    <tr><td>${esc(longDate(p.paidOn))}</td><td>${esc(p.method)}${p.reference ? ` · ${esc(p.reference)}` : ''}</td>
    <td class="r">${esc(money(p.amount))}</td></tr>`).join('');
  const title = b.direction === 'receivable' ? 'TAX INVOICE' : 'BILL';

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(b.billNo)}</title>
<style>
  @page { margin: 28px; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #18181B; font-size: 12px; margin: 0; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #00AB4E; padding-bottom: 14px; }
  h1 { margin: 0; font-size: 22px; }
  .muted { color: #71717A; }
  .tag { display: inline-block; padding: 3px 10px; border-radius: 4px; font-weight: 700; font-size: 11px;
         background: ${status === 'received' || status === 'paid' ? '#EFFEF4; color:#106B36' : status === 'overdue' ? '#FEF2F2; color:#B91C1C' : '#FFF8EB; color:#92610E'}; }
  .grid { display: flex; justify-content: space-between; margin: 18px 0; gap: 24px; }
  .box h3 { margin: 0 0 4px; font-size: 11px; color: #71717A; letter-spacing: .5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th { text-align: left; background: #F4F4F5; padding: 8px; font-size: 11px; }
  td { padding: 8px; border-bottom: 1px solid #E4E4E7; vertical-align: top; }
  .r { text-align: right; }
  .totals { width: 260px; margin-left: auto; margin-top: 12px; }
  .totals td { border: none; padding: 4px 8px; }
  .grand td { font-size: 15px; font-weight: 700; border-top: 2px solid #18181B; padding-top: 8px; }
  .due td { font-weight: 700; color: ${balance(b) > 0 ? '#B91C1C' : '#106B36'}; }
  .foot { margin-top: 28px; padding-top: 12px; border-top: 1px solid #E4E4E7; font-size: 11px; }
</style></head>
<body>
  ${IS_DEMO ? '<div style="position:fixed;top:40%;left:0;right:0;text-align:center;transform:rotate(-24deg);font-size:54px;font-weight:800;color:rgba(245,158,11,0.18);pointer-events:none">DEMO — NOT A VALID INVOICE</div>' : ''}
  <div class="top">
    <div>
      <h1>${esc(s.businessName || 'My Business')}</h1>
      ${s.address ? `<div class="muted">${esc(s.address)}</div>` : ''}
      <div class="muted">${[s.phone, s.email].filter(Boolean).map(esc).join(' · ')}</div>
      ${s.gstin ? `<div class="muted">GSTIN: ${esc(s.gstin)}</div>` : ''}
    </div>
    <div style="text-align:right">
      <div style="font-size:16px;font-weight:700">${title}</div>
      <div>${esc(b.billNo)}</div>
      <div style="margin-top:6px"><span class="tag">${STATUS_LABEL[status]}</span></div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <h3>${b.direction === 'receivable' ? 'BILL TO' : 'FROM'}</h3>
      <div style="font-size:14px;font-weight:700">${esc(b.contactName)}</div>
      ${contact?.address ? `<div class="muted">${esc(contact.address)}</div>` : ''}
      ${contact?.phone ? `<div class="muted">${esc(contact.phone)}</div>` : ''}
      ${contact?.gstin ? `<div class="muted">GSTIN: ${esc(contact.gstin)}</div>` : ''}
    </div>
    <div class="box" style="text-align:right">
      <h3>DATES</h3>
      <div>Issued: ${esc(longDate(b.issueDate))}</div>
      <div>Due: <b>${esc(longDate(b.dueDate))}</b></div>
    </div>
  </div>

  <table>
    <thead><tr><th>#</th><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>

  <table class="totals">
    <tr><td>Subtotal</td><td class="r">${esc(money(subTotal(b)))}</td></tr>
    ${b.taxPercent > 0 ? `<tr><td>GST ${esc(b.taxPercent)}%</td><td class="r">${esc(money(tax(b)))}</td></tr>` : ''}
    ${b.discount > 0 ? `<tr><td>Discount</td><td class="r">−${esc(money(b.discount))}</td></tr>` : ''}
    <tr class="grand"><td>Total</td><td class="r">${esc(money(total(b)))}</td></tr>
    ${paid(b) > 0 ? `<tr><td>Paid</td><td class="r">${esc(money(paid(b)))}</td></tr>` : ''}
    <tr class="due"><td>Balance due</td><td class="r">${esc(money(Math.max(0, balance(b))))}</td></tr>
  </table>

  ${payments ? `<h3 style="margin-top:22px;font-size:12px">Payments received</h3>
  <table><thead><tr><th>Date</th><th>Method</th><th class="r">Amount</th></tr></thead><tbody>${payments}</tbody></table>` : ''}

  <div class="foot">
    ${b.note ? `<div><b>Note:</b> ${esc(b.note)}</div>` : ''}
    ${s.upiId && balance(b) > 0 && b.direction === 'receivable' ? `<div style="margin-top:6px"><b>Pay by UPI:</b> ${esc(s.upiId)}</div>` : ''}
    <div class="muted" style="margin-top:10px">Thank you for your business. · Generated with GramConnect Bills</div>
  </div>
</body></html>`;
}

/**
 * Phone: create a PDF file and open the share sheet (WhatsApp, email, Drive…).
 * Web: open the bill in a new tab with the print dialog (Save as PDF).
 */
export async function shareBillPdf(b: Bill, s: Settings, contact?: Contact) {
  const html = billHtml(b, s, contact);
  if (Platform.OS === 'web') {
    const w = window.open('', '_blank');
    if (!w) throw new Error('Allow pop-ups for this site to print the bill.');
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Share ${b.billNo}` });
}
