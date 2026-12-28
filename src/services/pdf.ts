import { IS_DEMO } from '@/config/variant';
import { balance, getStatus, paid, subTotal, tax, total } from '@/domain/bill';
import { Bill, Contact, Settings } from '@/types';
import { money } from '@/utils/format';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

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
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(b.billNo)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  html { color-scheme: light; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #18252b; font-size: 12px; line-height: 1.5; margin: 0; background: #e9eef1; }
  .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; max-width: 210mm; margin: 18px auto 0; padding: 0 4px; color: #40535b; }
  .toolbar button { background: #087849; color: white; border: 0; border-radius: 8px; padding: 10px 18px; font: inherit; font-weight: 600; cursor: pointer; }
  .sheet { width: 210mm; min-height: 297mm; margin: 16px auto 32px; padding: 14mm; background: white; border: 2px solid #087849; border-radius: 8px; box-shadow: 0 8px 28px #19313c20; overflow-wrap: anywhere; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 3px solid #087849; padding-bottom: 22px; }
  .top > div { min-width: 0; }
  h1 { margin: 0 0 5px; font-size: 26px; line-height: 1.2; letter-spacing: -.7px; color: #142a32; }
  .muted { color: #536971; }
  .tag { display: inline-block; padding: 4px 12px; border-radius: 20px; font-weight: 700; font-size: 10px; letter-spacing: .5px;
         background: ${status === 'received' || status === 'paid' ? '#EFFEF4; color:#106B36' : status === 'overdue' ? '#FEF2F2; color:#B91C1C' : '#FFF8EB; color:#92610E'}; }
  .grid { display: flex; justify-content: space-between; margin: 24px 0; gap: 16px; }
  .box { flex: 1; min-width: 0; background: #f4f8f7; border: 1px solid #dce8e3; border-radius: 8px; padding: 14px; }
  .box h3 { margin: 0 0 6px; font-size: 10px; color: #42665a; letter-spacing: 1px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; border: 2px solid #087849; }
  th { text-align: left; background: #e9f2ee; color: #234d3c; padding: 10px 8px; font-size: 11px; border: 1px solid #087849; }
  td { padding: 11px 8px; border: 1px solid #087849; vertical-align: top; }
  tr { break-inside: avoid; }
  thead { display: table-header-group; }
  .r { text-align: right; }
  .totals { width: 290px; max-width: 100%; margin-left: auto; margin-top: 18px; break-inside: avoid; }
  .totals td { border: none; padding: 5px 8px; }
  .grand td { font-size: 16px; font-weight: 700; border-top: 2px solid #087849; padding-top: 9px; }
  .due td { font-weight: 700; color: ${balance(b) > 0 ? '#B91C1C' : '#106B36'}; }
  .foot { margin-top: 28px; padding-top: 14px; border-top: 1px solid #dfe7e5; font-size: 11px; color: #536971; }
  .signature-grid { display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; margin: 48px 0 20px; break-inside: avoid; }
  .signature-box { width: 42%; min-height: 92px; text-align: center; }
  .signature-line { margin-top: 58px; border-top: 1px solid #536971; padding-top: 7px; font-weight: 700; }
  @media screen and (max-width: 850px) {
    .toolbar { margin: 12px 12px 0; }
    .sheet { width: calc(100% - 24px); min-height: 0; margin: 12px auto 24px; padding: 18px; }
  }
  @media screen and (max-width: 480px) {
    .top, .grid { flex-direction: column; }
    .top > div:last-child, .box:last-child { text-align: left !important; }
    .box { width: 100%; }
    .sheet { padding: 12px; font-size: 11px; }
    th, td { padding: 7px 3px; }
    .signature-grid { gap: 16px; }
    .signature-box { width: 46%; }
  }
  @media print {
    body { background: white; }
    .toolbar { display: none; }
    .sheet { width: auto; min-height: 0; margin: 0; padding: 0; border: 0; border-radius: 0; box-shadow: none; }
    th, .box, .tag { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  }
</style></head>
<body>
  <div class="toolbar"><span>Invoice preview</span><button type="button" onclick="window.print()">Print / Save PDF</button></div>
  <main class="sheet">
  ${IS_DEMO ? '<div style="position:fixed;top:40%;left:0;right:0;text-align:center;transform:rotate(-24deg);font-size:54px;font-weight:800;color:rgba(245,158,11,0.18);pointer-events:none">DEMO — NOT A VALID INVOICE</div>' : ''}
  <div class="top" style="text-align:center">
    <div>
      <h1>${esc(s.businessName || 'My Business')}</h1>
      ${s.address ? `<div class="muted">${esc(s.address)}</div>` : ''}
      <div class="muted">${[s.phone, s.email].filter(Boolean).map(esc).join(' · ')}</div>
      ${s.gstin ? `<div class="muted">GSTIN: ${esc(s.gstin)}</div>` : ''}
    </div>
    <div style="text-align:center">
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

  <div class="signature-grid">
    <div class="signature-box">
      <div class="signature-line">Customer / Receiver Signature</div>
    </div>
    <div class="signature-box">
      <div>For ${esc(s.businessName || 'My Business')}</div>
      ${s.ownerName ? `<div class="muted">${esc(s.ownerName)}</div>` : ''}
      <div class="signature-line">Authorized Signatory</div>
    </div>
  </div>

  <div class="foot">
    ${b.note ? `<div><b>Note:</b> ${esc(b.note)}</div>` : ''}
    ${s.upiId && balance(b) > 0 && b.direction === 'receivable' ? `<div style="margin-top:6px"><b>Pay by UPI:</b> ${esc(s.upiId)}</div>` : ''}
    <div class="muted" style="margin-top:10px">Thank you for your business. · Generated with GramConnect Bills</div>
  </div>
  </main>
</body></html>`;
}

/**
 * Phone: create a PDF file and open the share sheet (WhatsApp, email, Drive…).
 * Web: open the bill in a new tab with the print dialog (Save as PDF).
 */
export async function shareBillPdf(b: Bill, s: Settings, contact?: Contact) {
  const html = billHtml(b, s, contact);
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const w = window.open(url, '_blank');
    if (!w) {
      URL.revokeObjectURL(url);
      throw new Error('Allow pop-ups for this site to preview the bill.');
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Share ${b.billNo}` });
}
