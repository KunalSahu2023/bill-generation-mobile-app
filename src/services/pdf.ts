
import { IS_DEMO } from '@/config/variant';
import {
  balance,
  getStatus,
  paid,
  subTotal,
  tax,
  total,
} from '@/domain/bill';
import { Bill, Contact, Settings } from '@/types';
import { money } from '@/utils/format';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const esc = (value: string | number | undefined | null) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const longDate = (iso: string) => {
  if (!iso) return '-';

  const [year, month, day] = iso.split('-').map(Number);

  if (!year || !month || !day) return esc(iso);

  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const STATUS_LABEL: Record<string, string> = {
  draft: 'DRAFT',
  sent: 'UNPAID',
  pending: 'UNPAID',
  partial: 'PARTLY PAID',
  overdue: 'OVERDUE',
  received: 'PAID',
  paid: 'PAID',
};

/**
 * Generates a professional A4 invoice / purchase bill.
 * Only the business owner's authorised signature is displayed.
 */
export function billHtml(
  b: Bill,
  s: Settings,
  contact?: Contact,
) {
  const status = getStatus(b);
  const isInvoice = b.direction === 'receivable';

  const businessName = s.businessName || 'Ayush Printing Press';
  const invoiceTitle = isInvoice ? 'TAX INVOICE' : 'PURCHASE BILL';

  const subtotal = subTotal(b);
  const gstAmount = tax(b);
  const grandTotal = total(b);
  const paidAmount = paid(b);
  const balanceAmount = Math.max(0, balance(b));

  const statusClass =
    status === 'received' || status === 'paid'
      ? 'status-paid'
      : status === 'overdue'
        ? 'status-overdue'
        : status === 'draft'
          ? 'status-draft'
          : 'status-pending';

  const rows = b.items.length
    ? b.items
      .map(
        (item, index) => `
            <tr>
              <td class="item-number">${index + 1}</td>
              <td class="item-description">
                <strong>${esc(item.description)}</strong>
              </td>
              <td class="number">${esc(item.qty)}</td>
              <td class="number">${esc(money(item.rate))}</td>
              <td class="number amount">
                ${esc(money(item.qty * item.rate))}
              </td>
            </tr>
          `,
      )
      .join('')
    : `
        <tr>
          <td colspan="5" class="empty-row">
            No items added
          </td>
        </tr>
      `;

  const paymentRows = (b.payments ?? [])
    .map(
      (payment, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${esc(longDate(payment.paidOn))}</td>
          <td>
            ${esc(payment.method)}
            ${payment.reference
          ? `<div class="payment-reference">Ref: ${esc(payment.reference)}</div>`
          : ''
        }
          </td>
          <td class="number">${esc(money(payment.amount))}</td>
        </tr>
      `,
    )
    .join('');

  const businessContact = [s.phone].filter(Boolean);

  const customerContact = [
    contact?.phone,
    contact?.email,
  ].filter(Boolean);

  const isPaid = balanceAmount <= 0;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <title>${esc(invoiceTitle)} - ${esc(b.billNo)}</title>

  <style>
    @page {
      size: A4;
      margin: 12mm;
    }

    * {
      box-sizing: border-box;
    }

    html {
      color-scheme: light;
    }

    body {
      margin: 0;
      background: #edf1f5;
      color: #1f2937;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11px;
      line-height: 1.55;
    }

    .toolbar {
      width: 210mm;
      max-width: calc(100% - 24px);
      margin: 18px auto 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      color: #475569;
    }

    .toolbar button {
      background: #14532d;
      color: #ffffff;
      border: 0;
      border-radius: 6px;
      padding: 10px 18px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .sheet {
      position: relative;
      width: 210mm;
      min-height: 297mm;
      margin: 16px auto 32px;
      padding: 13mm;
      background: #ffffff;
      border: 1px solid #dce3e9;
      box-shadow: 0 8px 30px rgba(15, 23, 42, 0.08);
      overflow: hidden;
    }

    /* Normal invoice watermark */
    .brand-watermark {
      position: absolute;
      top: 43%;
      left: 0;
      right: 0;
      z-index: 0;
      text-align: center;
      transform: rotate(-28deg);
      font-size: 38px;
      line-height: 1.2;
      font-weight: 800;
      letter-spacing: 3px;
      color: rgba(20, 83, 45, 0.10);
      pointer-events: none;
      user-select: none;
      white-space: nowrap;
    }

    .sheet > *:not(.brand-watermark):not(.demo-watermark) {
      position: relative;
      z-index: 1;
    }

    /* Demo watermark */
    .demo-watermark {
      position: absolute;
      top: 42%;
      left: 0;
      right: 0;
      z-index: 10;
      text-align: center;
      transform: rotate(-25deg);
      font-size: 52px;
      font-weight: 800;
      color: rgba(245, 158, 11, 0.16);
      pointer-events: none;
    }

    /* Centered business header */

    .header {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 8px;
      padding-bottom: 18px;
      border-bottom: 3px solid #14532d;
      text-align: center;
    }

    .business-info {
      width: 100%;
      min-width: 0;
      text-align: center;
    }

    .business-name {
      margin: 2px 0 5px;
      color: #14532d;
      font-size: 25px;
      line-height: 1.25;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }

    .business-detail {
      color: #475569;
      font-size: 10.5px;
      margin-top: 3px;
      text-align: center;
    }

    .gst-number {
      margin-top: 7px;
      font-weight: 700;
      color: #334155;
    }

    .invoice-heading {
      width: 100%;
      text-align: center;
    }

    .invoice-heading h2 {
      margin: 0;
      color: #14532d;
      font-size: 23px;
      font-weight: 800;
      letter-spacing: 1.5px;
    }

    .invoice-meta {
      text-align: center;
    }

    .invoice-number {
      font-size: 12px;
      font-weight: 700;
      color: #1e293b;
    }

    .status {
      display: inline-block;
      margin-top: 7px;
      padding: 5px 11px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.6px;
    }

    .status-paid {
      color: #166534;
      background: #dcfce7;
    }

    .status-pending {
      color: #92400e;
      background: #fef3c7;
    }

    .status-overdue {
      color: #991b1b;
      background: #fee2e2;
    }

    .status-draft {
      color: #475569;
      background: #e2e8f0;
    }

    /* Customer and invoice information */

    .information-grid {
      display: grid;
      grid-template-columns: 1.25fr 0.85fr;
      gap: 14px;
      margin: 22px 0;
    }

    .info-card {
      padding: 13px 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 5px;
      min-width: 0;
    }

    .section-label {
      margin: 0 0 10px;
      color: #64748b;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.1px;
      text-transform: uppercase;
    }

    .contact-name {
      margin-bottom: 5px;
      color: #0f172a;
      font-size: 14px;
      font-weight: 800;
    }

    .info-line {
      margin-top: 3px;
      color: #475569;
      font-size: 10.5px;
    }

    .date-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 5px 0;
      border-bottom: 1px solid #e8edf2;
    }

    .date-row:last-child {
      border-bottom: 0;
    }

    .date-label {
      color: #64748b;
    }

    .date-value {
      text-align: right;
      color: #1e293b;
      font-weight: 700;
    }

    /* Items table */

    .items-heading {
      margin: 25px 0 8px;
      color: #0f172a;
      font-size: 12px;
      font-weight: 800;
    }

    .items-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      border: 1px solid #d5dde5;
    }

    .items-table thead {
      display: table-header-group;
    }

    .items-table th {
      padding: 11px 8px;
      background: #14532d;
      color: #ffffff;
      border: 1px solid #14532d;
      font-size: 9.5px;
      font-weight: 700;
      text-align: left;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .items-table td {
      padding: 11px 8px;
      border: 1px solid #e2e8f0;
      color: #334155;
      vertical-align: top;
    }

    .items-table tbody tr:nth-child(even) {
      background: #f8fafc;
    }

    .item-number {
      width: 35px;
      text-align: center;
    }

    .item-description {
      font-weight: 600;
    }

    .number {
      text-align: right !important;
      white-space: nowrap;
    }

    .amount {
      font-weight: 700;
      color: #0f172a !important;
    }

    .empty-row {
      text-align: center;
      padding: 24px !important;
      color: #94a3b8 !important;
    }

    /* Amount summary */

    .summary-layout {
      display: flex;
      justify-content: flex-end;
      margin-top: 18px;
    }

    .summary {
      width: 285px;
      max-width: 100%;
      border: 1px solid #e2e8f0;
      border-radius: 5px;
      overflow: hidden;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      gap: 15px;
      padding: 8px 12px;
      border-bottom: 1px solid #edf1f5;
      color: #475569;
    }

    .summary-row:last-child {
      border-bottom: 0;
    }

    .summary-value {
      text-align: right;
      white-space: nowrap;
      font-weight: 700;
      color: #1e293b;
    }

    .grand-total {
      padding: 12px;
      background: #14532d;
      color: #ffffff;
      font-size: 14px;
      font-weight: 800;
    }

    .grand-total .summary-value {
      color: #ffffff;
      font-size: 15px;
    }

    .balance-row {
      background: #f0fdf4;
      color: #14532d;
      font-weight: 800;
    }

    .balance-row .summary-value {
      color: ${isPaid ? '#166534' : '#b91c1c'};
    }

    /* Payment details */

    .payments-section {
      margin-top: 25px;
      break-inside: avoid;
    }

    .payments-title {
      margin: 0 0 9px;
      color: #0f172a;
      font-size: 12px;
      font-weight: 800;
    }

    .payments-table {
      width: 100%;
      border-collapse: collapse;
    }

    .payments-table th {
      padding: 8px;
      text-align: left;
      color: #475569;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      font-size: 9px;
      text-transform: uppercase;
    }

    .payments-table td {
      padding: 8px;
      border: 1px solid #e2e8f0;
      color: #475569;
    }

    .payment-reference {
      color: #94a3b8;
      font-size: 9px;
    }

    /* Notes and owner signature */

    .bottom-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 25px;
      margin-top: 35px;
      break-inside: avoid;
    }

    .notes {
      flex: 1;
      min-width: 0;
      color: #475569;
      font-size: 10px;
    }

    .notes-title {
      margin-bottom: 5px;
      color: #334155;
      font-weight: 800;
    }

    .upi-detail {
      margin-top: 9px;
      color: #14532d;
      font-weight: 700;
    }

    .signature {
      width: 210px;
      min-width: 180px;
      text-align: center;
    }

    .signature-space {
      height: 85px;
    }

    .signature-line {
      padding-top: 7px;
      border-top: 1px solid #334155;
      color: #0f172a;
      font-size: 10px;
      font-weight: 800;
    }

    .signature-owner {
      margin-top: 3px;
      color: #64748b;
      font-size: 9px;
    }

    .signature-business {
      margin-bottom: 5px;
      color: #334155;
      font-size: 10px;
      font-weight: 700;
    }

    /* Footer */

    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #dce3e9;
      text-align: center;
      color: #64748b;
      font-size: 9px;
    }

    .footer-thanks {
      color: #14532d;
      font-weight: 800;
      font-size: 11px;
      margin-bottom: 3px;
    }

    @media screen and (max-width: 850px) {
      .sheet {
        width: calc(100% - 24px);
        min-height: 0;
        padding: 22px;
      }
    }

    @media screen and (max-width: 560px) {
      .information-grid {
        grid-template-columns: 1fr;
      }

      .bottom-section {
        flex-direction: column;
        align-items: stretch;
      }

      .signature {
        align-self: flex-end;
      }

      .items-table th,
      .items-table td {
        padding: 7px 4px;
        font-size: 9px;
      }

      .items-table {
        font-size: 9px;
      }

      .summary {
        width: 100%;
      }

      .brand-watermark {
        font-size: 25px;
      }
    }

    @media print {
      body {
        background: #ffffff;
      }

      .toolbar {
        display: none !important;
      }

      .sheet {
        width: auto;
        min-height: 0;
        margin: 0;
        padding: 0;
        border: 0;
        box-shadow: none;
        overflow: visible;
      }

      .items-table th,
      .grand-total,
      .status {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }

      tr,
      .info-card,
      .summary,
      .bottom-section {
        break-inside: avoid;
      }
    }
  </style>
</head>

<body>
  <div class="toolbar">
    <span>Ayush Printing Press · Invoice Preview</span>
    <button type="button" onclick="window.print()">
      Print / Save PDF
    </button>
  </div>

  <main class="sheet">

    ${!IS_DEMO
      ? `<div class="brand-watermark" aria-hidden="true">${esc(businessName)}</div>`
      : ''
    }

    ${IS_DEMO
      ? '<div class="demo-watermark">DEMO — NOT A VALID INVOICE</div>'
      : ''
    }

    <!-- CENTERED BUSINESS HEADER -->

    <header class="header">

      <div class="invoice-heading">
        <h2>${esc(invoiceTitle)}</h2>
      </div>

      <div class="business-info">

        <h1 class="business-name">${esc(businessName)}</h1>

        ${s.address
      ? `<div class="business-detail">${esc(s.address)}</div>`
      : ''
    }

        ${businessContact.length
      ? `<div class="business-detail">${businessContact.map(esc).join(' · ')}</div>`
      : ''
    }

        ${s.gstin
      ? `<div class="business-detail gst-number">GSTIN: ${esc(s.gstin)}</div>`
      : ''
    }

      </div>

      <div class="invoice-meta">

        <div class="invoice-number">
          Invoice No: ${esc(b.billNo)}
        </div>

        <span class="status ${statusClass}">
          ${esc(STATUS_LABEL[status] ?? status.toUpperCase())}
        </span>

      </div>

    </header>

    <!-- CUSTOMER / VENDOR INFORMATION -->

    <section class="information-grid">

      <div class="info-card">

        <div class="section-label">
          ${isInvoice ? 'Bill To' : 'Vendor / Supplier'}
        </div>

        <div class="contact-name">
          ${esc(b.contactName)}
        </div>

        ${contact?.address
      ? `<div class="info-line">${esc(contact.address)}</div>`
      : ''
    }

        ${customerContact.length
      ? `<div class="info-line">${customerContact.map(esc).join(' · ')}</div>`
      : ''
    }

        ${contact?.gstin
      ? `<div class="info-line"><strong>GSTIN:</strong> ${esc(contact.gstin)}</div>`
      : ''
    }

      </div>

      <div class="info-card">

        <div class="section-label">
          ${isInvoice ? 'Invoice Details' : 'Bill Details'}
        </div>

        <div class="date-row">
          <span class="date-label">Document No.</span>
          <span class="date-value">${esc(b.billNo)}</span>
        </div>

        <div class="date-row">
          <span class="date-label">Issue Date</span>
          <span class="date-value">${esc(longDate(b.issueDate))}</span>
        </div>

        <div class="date-row">
          <span class="date-label">Due Date</span>
          <span class="date-value">${esc(longDate(b.dueDate))}</span>
        </div>

      </div>

    </section>

    <!-- ITEM DETAILS -->

    <h3 class="items-heading">
      ${isInvoice ? 'Description of Goods / Services' : 'Purchased Goods / Services'}
    </h3>

    <table class="items-table">

      <colgroup>
        <col style="width: 7%" />
        <col style="width: 43%" />
        <col style="width: 12%" />
        <col style="width: 18%" />
        <col style="width: 20%" />
      </colgroup>

      <thead>
        <tr>
          <th>#</th>
          <th>Description</th>
          <th class="number">Qty</th>
          <th class="number">Rate</th>
          <th class="number">Amount</th>
        </tr>
      </thead>

      <tbody>
        ${rows}
      </tbody>

    </table>

    <!-- TOTALS -->

    <section class="summary-layout">

      <div class="summary">

        <div class="summary-row">
          <span>Subtotal</span>
          <span class="summary-value">${esc(money(subtotal))}</span>
        </div>

        ${b.taxPercent > 0
      ? `
              <div class="summary-row">
                <span>GST (${esc(b.taxPercent)}%)</span>
                <span class="summary-value">${esc(money(gstAmount))}</span>
              </div>
            `
      : ''
    }

        ${b.discount > 0
      ? `
              <div class="summary-row">
                <span>Discount</span>
                <span class="summary-value">−${esc(money(b.discount))}</span>
              </div>
            `
      : ''
    }

        <div class="summary-row grand-total">
          <span>Grand Total</span>
          <span class="summary-value">${esc(money(grandTotal))}</span>
        </div>

        ${paidAmount > 0
      ? `
              <div class="summary-row">
                <span>Amount Paid</span>
                <span class="summary-value">${esc(money(paidAmount))}</span>
              </div>
            `
      : ''
    }

        <div class="summary-row balance-row">
          <span>Balance Due</span>
          <span class="summary-value">${esc(money(balanceAmount))}</span>
        </div>

      </div>

    </section>

    <!-- PAYMENT HISTORY -->

    ${paymentRows
      ? `
          <section class="payments-section">

            <h3 class="payments-title">
              Payment History
            </h3>

            <table class="payments-table">

              <thead>
                <tr>
                  <th>#</th>
                  <th>Date</th>
                  <th>Payment Method</th>
                  <th class="number">Amount</th>
                </tr>
              </thead>

              <tbody>
                ${paymentRows}
              </tbody>

            </table>

          </section>
        `
      : ''
    }

    <!-- NOTES AND BUSINESS OWNER SIGNATURE -->

    <section class="bottom-section">

      <div class="notes">

        ${b.note
      ? `
              <div class="notes-title">Notes</div>
              <div>${esc(b.note)}</div>
            `
      : ''
    }

        ${s.upiId && balanceAmount > 0 && isInvoice
      ? `
              <div class="upi-detail">
                UPI Payment: ${esc(s.upiId)}
              </div>
            `
      : ''
    }

      </div>

      <!-- ONLY BUSINESS OWNER SIGNATURE -->

      <div class="signature">

        <div class="signature-space"></div>

        <div class="signature-line">
          Authorised Signatory
        </div>

        ${s.ownerName
      ? `<div class="signature-owner">${esc(s.ownerName)}</div>`
      : ''
    }

      </div>

    </section>

    <!-- FOOTER -->

    <footer class="footer">

      <div class="footer-thanks">
        Thank you!
      </div>

    </footer>

  </main>
</body>
</html>`;
}

/**
 * Phone:
 * Generate a PDF and open the share sheet.
 *
 * Web:
 * Open the invoice preview in a new tab.
 * The user can print or save it as PDF.
 */
export async function shareBillPdf(
  b: Bill,
  s: Settings,
  contact?: Contact,
) {
  const html = billHtml(b, s, contact);

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(
      new Blob([html], { type: 'text/html' }),
    );

    const preview = window.open(url, '_blank');

    if (!preview) {
      URL.revokeObjectURL(url);

      throw new Error(
        'Allow pop-ups for this site to preview the invoice.',
      );
    }

    setTimeout(() => URL.revokeObjectURL(url), 60000);

    return;
  }

  const { uri } = await Print.printToFileAsync({
    html,
  });

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error(
      'Sharing is not available on this device.',
    );
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `Share ${b.billNo}`,
  });
}
