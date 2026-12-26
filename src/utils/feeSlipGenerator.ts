import type { Student } from '../types';

export const generateFeeReceiptPdf = (
  student: Student,
  paymentItem?: {
    id: string;
    amount: number;
    method: string;
    status: string;
    date: string;
    recordedBy?: string;
    remarks?: string;
    applicationId?: string;
    universityName?: string;
    programName?: string;
  }
) => {
  const total = Number((student as any).totalFee ?? 0);
  const paid = Number((student as any).paidFee ?? 0);
  const remaining = Math.max(0, total - paid);

  const receiptNo = paymentItem?.id
    ? `REC-${paymentItem.id.replace(/^pay-/, '').substring(0, 10).toUpperCase()}`
    : `REC-${Date.now().toString().slice(-8)}`;

  const transDate = paymentItem?.date
    ? new Date(paymentItem.date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

  const printWindow = window.open('', '_blank', 'width=900,height=1000');
  if (!printWindow) {
    alert('Please allow popups to view and download the fee slip PDF.');
    return;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Fee_Receipt_${(student.name || 'Student').replace(/\s+/g, '_')}_${receiptNo}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 15mm 15mm 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    body {
      background-color: #ffffff;
      color: #0f172a;
      line-height: 1.45;
      font-size: 13px;
      padding: 10px;
    }
    .receipt-container {
      max-width: 800px;
      margin: 0 auto;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0,0,0,0.04);
      background: #ffffff;
    }
    .header-banner {
      width: 100%;
      display: block;
      line-height: 0;
      border-bottom: 2px solid #3b82f6;
    }
    .header-banner img {
      width: 100%;
      height: auto;
      display: block;
      object-fit: cover;
    }
    .content {
      padding: 24px 28px;
    }
    .doc-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 16px;
      border-bottom: 1px dashed #cbd5e1;
      margin-bottom: 20px;
    }
    .doc-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.3px;
      text-transform: uppercase;
    }
    .doc-subtitle {
      font-size: 11px;
      color: #64748b;
      margin-top: 2px;
      font-weight: 500;
    }
    .badge-paid {
      display: inline-block;
      padding: 5px 12px;
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #a7f3d0;
      border-radius: 20px;
      font-weight: 800;
      font-size: 11px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }
    .info-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 16px;
    }
    .info-card h4 {
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.6px;
      margin-bottom: 8px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      margin-bottom: 4px;
    }
    .info-label {
      color: #64748b;
    }
    .info-val {
      font-weight: 600;
      color: #0f172a;
      text-align: right;
    }
    .table-container {
      margin-bottom: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid #cbd5e1;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    th.text-right, td.text-right {
      text-align: right;
    }
    td {
      padding: 10px 12px;
      border-bottom: 1px solid #f1f5f9;
      color: #1e293b;
    }
    .totals-box {
      width: 320px;
      margin-left: auto;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 20px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      margin-bottom: 6px;
      color: #475569;
    }
    .totals-row.final {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
    }
    .totals-row.balance {
      color: #b45309;
      font-weight: 700;
    }
    .totals-row.paid {
      color: #047857;
      font-weight: 700;
    }
    .legal-notice {
      background: #f1f5f9;
      border-left: 3px solid #3b82f6;
      padding: 10px 14px;
      font-size: 11px;
      color: #475569;
      border-radius: 0 6px 6px 0;
    }
    .footer-bar {
      margin-top: 24px;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      color: #94a3b8;
    }
    .action-bar {
      text-align: center;
      margin-top: 16px;
      padding: 12px;
    }
    .btn-print {
      background: #2563eb;
      color: white;
      border: none;
      padding: 9px 24px;
      font-size: 13px;
      font-weight: 700;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(37,99,235,0.25);
    }
    .btn-print:hover {
      background: #1d4ed8;
    }
    @media print {
      body {
        padding: 0;
        background: transparent;
      }
      .receipt-container {
        border: none;
        box-shadow: none;
        max-width: 100%;
      }
      .action-bar {
        display: none !important;
      }
    }
  </style>
</head>
<body>

  <div class="action-bar">
    <button class="btn-print" onclick="window.print()">📥 Print / Save as PDF</button>
  </div>

  <div class="receipt-container">
    <div class="header-banner">
      <img src="/fee-slip-header.png" alt="i3 Global Education Official Fee Receipt Banner" onerror="this.src='/i3_logo-removebg-preview.png'; this.style.maxHeight='80px'; this.style.padding='15px';">
    </div>

    <div class="content">
      <div class="doc-meta">
        <div>
          <div class="doc-title">Official Fee Acknowledgement Slip</div>
          <div class="doc-subtitle">Study Abroad Consultancy & Processing Financial Document</div>
        </div>
        <div>
          <span class="badge-paid">Payment Verified</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="info-card">
          <h4>Student Client Details</h4>
          <div class="info-row">
            <span class="info-label">Student Name:</span>
            <span class="info-val">${student.name || 'Student Client'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Email:</span>
            <span class="info-val">${student.email || 'N/A'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Contact Phone:</span>
            <span class="info-val">${student.phone || 'N/A'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Target Destination:</span>
            <span class="info-val">${student.country || 'Target Country'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Selected University:</span>
            <span class="info-val">${student.preferredUniversity || 'University Partner'}</span>
          </div>
        </div>

        <div class="info-card">
          <h4>Voucher & Transaction Info</h4>
          <div class="info-row">
            <span class="info-label">Receipt / Slip #:</span>
            <span class="info-val" style="font-family: monospace; color: #2563eb;">${receiptNo}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Issuance Date:</span>
            <span class="info-val">${transDate}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Consultant Ref Code:</span>
            <span class="info-val">${student.referralNumber || 'HQ-DIRECT'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Payment Channel:</span>
            <span class="info-val">${paymentItem?.method || (student as any).paymentMethod || 'Online Bank Transfer'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Recorded Officer:</span>
            <span class="info-val">${paymentItem?.recordedBy || 'Accounts Desk'}</span>
          </div>
        </div>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th style="width: 50px;">#</th>
              <th>Description / Fee Category</th>
              <th>Status</th>
              <th class="text-right">Transaction / Allocated (PKR)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>01</td>
              <td>
                <strong>International Higher Education Consultancy Fee</strong><br>
                ${paymentItem?.applicationId ? `
                  <div style="margin-top: 4px; padding: 4px 8px; background: #eff6ff; border-left: 2px solid #3b82f6; border-radius: 4px;">
                    <span style="font-size: 11px; font-weight: 700; color: #1e40af;">Tagged Application: ${paymentItem.applicationId}</span>
                    <div style="font-size: 10px; color: #3b82f6; font-weight: 600;">${paymentItem.universityName || ''} ${paymentItem.programName ? `— ${paymentItem.programName}` : ''}</div>
                  </div>
                ` : `
                  <span style="font-size: 10px; color: #64748b;">Includes Profile Assessment, University Application Processing & Visa Guidance</span>
                `}
              </td>
              <td><span style="color: #047857; font-weight: 600;">Processed</span></td>
              <td class="text-right" style="font-weight: 700; font-family: monospace;">PKR ${(paymentItem?.amount ?? paid).toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="totals-box">
        <div class="totals-row">
          <span>Agreed Package Consultancy:</span>
          <span>PKR ${total.toLocaleString()}</span>
        </div>
        <div class="totals-row paid">
          <span>Current Paid Amount:</span>
          <span>PKR ${(paymentItem?.amount ?? paid).toLocaleString()}</span>
        </div>
        <div class="totals-row">
          <span>Cumulative Cleared Fee:</span>
          <span>PKR ${paid.toLocaleString()}</span>
        </div>
        <div class="totals-row final balance">
          <span>Outstanding Balance:</span>
          <span>PKR ${remaining.toLocaleString()}</span>
        </div>
      </div>

      <div class="legal-notice">
        <strong>Important Note:</strong> This is a computer-generated digital fee receipt issued by i3 Global Education. Payments once received are subject to our consultancy enrollment terms. For any fee verification queries, please quote your Receipt # <strong>${receiptNo}</strong> or Consultant Referral Code.
      </div>

      <div class="footer-bar">
        <span>© ${new Date().getFullYear()} i3 Global Education • Enterprise Study Abroad Network</span>
        <span>Secure Accounts Record Verification</span>
      </div>
    </div>
  </div>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => {
        window.print();
      }, 400);
    });
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};

