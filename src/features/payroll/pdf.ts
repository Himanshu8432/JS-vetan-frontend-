import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { PayrollReport, PayrollRow } from "../../api/types";
import { formatDate, monthLabel } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { paidDays } from "./payText";

// PDFs are made on the phone from plain HTML, so there is no PDF service to run or pay for.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const STYLE = `
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1B2430; font-size: 12px; margin: 0; padding: 28px; }
  h1 { font-size: 20px; margin: 0; color: #0B4A9E; }
  .sub { color: #5B6675; margin: 2px 0 18px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid #E3E8F0; }
  th { background: #F3F5F9; font-size: 11px; color: #5B6675; }
  td.n, th.n { text-align: right; }
  .total td { font-weight: bold; border-top: 2px solid #1B2430; border-bottom: none; }
  .net td { font-size: 15px; font-weight: bold; color: #0B4A9E; border-bottom: none; }
  .meta td { border: none; padding: 3px 0; }
  .meta td:first-child { color: #5B6675; width: 130px; }
  .foot { margin-top: 26px; color: #8A94A3; font-size: 10px; }
  .paid { color: #1E8A4C; font-weight: bold; }
  .pending { color: #B7791F; font-weight: bold; }
`;

function page(title: string, body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

export function payslipHtml(row: PayrollRow, companyName: string): string {
  const line = (label: string, value: string) => `<tr><td>${esc(label)}</td><td class="n">${esc(value)}</td></tr>`;
  const daily = row.payType === "DAILY";
  const body = `
    <h1>${esc(companyName)}</h1>
    <div class="sub">Payslip for ${esc(monthLabel(row.month))}</div>
    <table class="meta">
      <tr><td>Employee</td><td>${esc(row.name)}</td></tr>
      <tr><td>Employee ID</td><td>${esc(row.employeeCode)}</td></tr>
      <tr><td>Designation</td><td>${esc(row.designation)}${row.team ? ` · ${esc(row.team)}` : ""}</td></tr>
      ${row.paidAt ? `<tr><td>Paid on</td><td>${esc(formatDate(row.paidAt.slice(0, 10)))}</td></tr>` : ""}
    </table>
    <br />
    <table>
      <tr><th>Attendance</th><th class="n">Days</th></tr>
      ${line("Present", String(row.presentCount))}
      ${line("Absent", String(row.absentCount))}
      ${line("Leave", String(row.leaveCount))}
      ${row.unmarkedCount > 0 ? line("Not marked (not paid)", String(row.unmarkedCount)) : ""}
      ${line(daily ? "Days paid" : `Days paid (of ${row.daysInMonth})`, String(row.daysPaid))}
    </table>
    <br />
    <table>
      <tr><th>Earnings</th><th class="n">Amount</th></tr>
      ${line(daily ? "Wage per day" : "Monthly salary", formatInr(daily ? row.dailyWagePaise : row.monthlySalaryPaise))}
      ${line(`Gross for ${paidDays(row)}`, formatInr(row.grossPaise))}
      ${line("Advance deducted", `- ${formatInr(row.advanceDeductedPaise)}`)}
      <tr class="net"><td>Net pay</td><td class="n">${esc(formatInr(row.netPaise))}</td></tr>
    </table>
    <div class="foot">Gross = ${daily ? "wage per day × days paid" : "monthly salary × days paid ÷ days in the month"}. This is a computer-generated payslip.</div>`;
  return page(`Payslip ${row.name} ${row.month}`, body);
}

export function reportHtml(report: PayrollReport): string {
  const rows = report.items
    .map(
      (r, i) => `<tr>
        <td>${i + 1}</td>
        <td>${esc(r.name)}<br /><span style="color:#5B6675;font-size:10px">${esc(r.designation)}</span></td>
        <td class="n">${r.payType === "DAILY" ? esc(paidDays(r)) : `${r.daysPaid}/${r.daysInMonth}`}</td>
        <td class="n">${esc(formatInr(r.grossPaise))}</td>
        <td class="n">${esc(formatInr(r.advanceDeductedPaise))}</td>
        <td class="n">${esc(formatInr(r.netPaise))}</td>
        <td class="${r.payslipStatus === "PAID" ? "paid" : "pending"}">${r.payslipStatus === "PAID" ? "Paid" : "Pending"}</td>
      </tr>`,
    )
    .join("");
  const t = report.totals;
  const body = `
    <h1>${esc(report.companyName)}</h1>
    <div class="sub">Salary report for ${esc(monthLabel(report.month))}</div>
    <table>
      <tr><th>#</th><th>Name</th><th class="n">Days paid</th><th class="n">Gross</th><th class="n">Advance</th><th class="n">Net</th><th>Status</th></tr>
      ${rows}
      <tr class="total"><td></td><td>Total</td><td></td><td class="n">${esc(formatInr(t.grossPaise))}</td><td class="n">${esc(formatInr(t.advanceDeductedPaise))}</td><td class="n">${esc(formatInr(t.netPaise))}</td><td></td></tr>
    </table>
    <div class="foot">${t.paidCount} paid, ${t.pendingCount} pending. Pending rows are estimates until they are marked as paid.</div>`;
  return page(`Salary report ${report.month}`, body);
}

// On a phone: save the PDF and open the share sheet (WhatsApp, Drive, print...). On the web preview: the browser's print dialog.
export async function sharePdf(html: string, dialogTitle: string): Promise<void> {
  if (Platform.OS === "web") {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4 at 72 dpi; long reports run on to more pages
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this device.");
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle, UTI: "com.adobe.pdf" });
}
