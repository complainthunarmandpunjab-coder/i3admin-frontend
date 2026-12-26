export interface SalaryRecordSlipInput {
  slipNumber: string;
  staffName: string;
  referralNumber?: string;
  designation?: string;
  office?: string;
  month: string;
  baseSalary: number;
  bonus: number;
  otherDeductions: number;
  advanceDeducted: number;
  netPayable: number;
  paidAmount: number;
  status: string;
  paymentMethod: string;
  paidDate?: string;
  remarks?: string;
  authorizedBy?: string;
}

export const generateSalarySlipPdf = (record: SalaryRecordSlipInput) => {
  const printWindow = window.open('', '_blank', 'width=900,height=1000');
  if (!printWindow) {
    alert('Please allow popups to view and download the salary slip.');
    return;
  }

  const remaining = Math.max(0, Number(record.netPayable || 0) - Number(record.paidAmount || 0));
  const [yr, mo] = (record.month || '').split('-');
  const monthLabel =
    yr && mo
      ? new Date(Number(yr), Number(mo) - 1, 1).toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric'
        })
      : record.month;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Salary Slip - ${record.staffName} (${record.month})</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { margin: 0; padding: 28px; background: #f1f5f9; color: #0f172a; }
    .sheet { max-width: 780px; margin: 0 auto; background: #fff; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px rgba(15,23,42,0.08); }
    .banner { width: 100%; display: block; max-height: 130px; object-fit: cover; }
    .subhead { background: #0f172a; color: #fff; padding: 12px 26px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
    .subhead strong { font-size: 14px; letter-spacing: 0.04em; text-transform: uppercase; }
    .body { padding: 26px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 22px; background: #f8fafc; padding: 16px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
    .val { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    th { background: #f1f5f9; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 2px solid #cbd5e1; }
    td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    .amt { text-align: right; font-family: monospace; font-weight: 700; }
    .neg { color: #dc2626; }
    .pos { color: #059669; }
    .total-row td { background: #eef2ff; font-weight: 800; font-size: 14px; color: #1e1b4b; border-top: 2px solid #6366f1; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 28px; padding-top: 16px; border-top: 1px dashed #cbd5e1; font-size: 11px; color: #64748b; }
    .actions { text-align: center; margin-top: 18px; }
    .btn { background: #1e40af; color: #fff; border: none; padding: 10px 22px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; }
    @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; border: none; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <img src="${window.location.origin}/fee-slip-header.png" alt="i3 Global Education Header" class="banner" onerror="this.style.display='none'" />
    <div class="subhead">
      <strong>Employee Salary &amp; Payroll Slip</strong>
      <span>Slip #: ${record.slipNumber} &nbsp;|&nbsp; Period: ${monthLabel}</span>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div class="lbl">Employee Name</div>
          <div class="val">${record.staffName}</div>
        </div>
        <div>
          <div class="lbl">Designation &amp; Office</div>
          <div class="val">${record.designation || 'Staff'} (${record.office || 'Lahore HQ'})</div>
        </div>
        <div>
          <div class="lbl">Employee Ref Code</div>
          <div class="val">${record.referralNumber || 'N/A'}</div>
        </div>
        <div>
          <div class="lbl">Payment Status &amp; Method</div>
          <div class="val">${record.status} • ${record.paymentMethod || 'BANK_TRANSFER'}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Earnings / Deductions Breakdown</th>
            <th style="text-align:right">Amount (PKR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Monthly Base Salary</td>
            <td class="amt">PKR ${Number(record.baseSalary || 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td>Performance Bonus / Commission</td>
            <td class="amt pos">+ PKR ${Number(record.bonus || 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td>Salary Advance Deducted</td>
            <td class="amt neg">- PKR ${Number(record.advanceDeducted || 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td>Other Deductions / Leaves</td>
            <td class="amt neg">- PKR ${Number(record.otherDeductions || 0).toLocaleString()}</td>
          </tr>
          <tr class="total-row">
            <td>Net Salary Payable</td>
            <td class="amt">PKR ${Number(record.netPayable || 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td><strong>Paid Amount (${record.paidDate || 'Pending'})</strong></td>
            <td class="amt pos">PKR ${Number(record.paidAmount || 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td><strong>Remaining Balance</strong></td>
            <td class="amt ${remaining > 0 ? 'neg' : ''}">PKR ${remaining.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>

      ${record.remarks ? `<div style="font-size:12px;color:#475569;margin-bottom:14px;"><strong>Remarks:</strong> ${record.remarks}</div>` : ''}

      <div class="footer">
        <div>
          Authorized By: <strong>${record.authorizedBy || 'Accounts Desk'}</strong><br/>
          Generated: ${new Date().toLocaleString('en-GB')}
        </div>
        <div style="text-align:right;">
          <div style="border-top:1px solid #94a3b8;padding-top:4px;min-width:160px;">Employee / Accounts Signature</div>
        </div>
      </div>
    </div>
  </div>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};
