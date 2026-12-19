import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { PayrollReport, PayrollRow } from "../../api/types";
import { formatDate, monthLabel } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { amountInWords } from "../../lib/words";
import { LOGO_DATA_URI } from "./logoData";
import { paidDays } from "./payText";

// PDFs are made on the phone from plain HTML, so there is no PDF service to run or pay for.

const monthShort = (month: string) => monthLabel(month).slice(0, 3);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const STYLE = `
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1B2430; font-size: 12px; margin: 0; padding: 26px 28px; }
  h1 { font-size: 20px; margin: 0; color: #0B4A9E; }
  .sub { color: #5B6675; margin: 2px 0 18px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid #E3E8F0; }
  th { background: #F3F5F9; font-size: 11px; color: #5B6675; }
  td.n, th.n { text-align: right; }
  .total td { font-weight: bold; border-top: 2px solid #1B2430; border-bottom: none; }
  .foot { margin-top: 26px; color: #8A94A3; font-size: 10px; }
  .paid { color: #1E8A4C; font-weight: bold; }
  .pending { color: #B7791F; font-weight: bold; }

  /* Payslip: the usual bordered company format */
  .ps { border: 1.5px solid #1B2430; }
  .ps table { width: 100%; border-collapse: collapse; }
  .ps td, .ps th { border: 1px solid #1B2430; padding: 6px 8px; font-size: 11.5px; text-align: left; vertical-align: top; }
  .ps .brand { border: none; border-bottom: 1.5px solid #1B2430; padding: 12px 14px; }
  .ps .brand table td { border: none; padding: 0; vertical-align: middle; }
  .ps .logo { height: 54px; display: block; }
  .ps .coname { font-size: 20px; font-weight: bold; color: #0B4A9E; letter-spacing: .5px; }
  .ps .coaddr { font-size: 11px; color: #3A4452; margin-top: 3px; }
  .ps .titleband { text-align: center; font-weight: bold; font-size: 13px; letter-spacing: .5px; background: #E6EEF9; border-top: none; border-left: none; border-right: none; }
  .ps .k { background: #F5F7FA; color: #3A4452; width: 20%; }
  .ps .v { font-weight: bold; width: 30%; }
  .ps th { background: #E6EEF9; font-size: 11px; text-transform: uppercase; letter-spacing: .5px; }
  .ps td.n, .ps th.n { text-align: right; }
  .ps .money td { height: 26px; }
  .ps .totals td { font-weight: bold; background: #F5F7FA; }
  .ps .netrow td { font-size: 13.5px; font-weight: bold; background: #E6EEF9; }
  .ps .words td { font-size: 11px; }
  .ps .sign td { border: none; height: 62px; vertical-align: bottom; width: 50%; font-size: 11px; color: #3A4452; padding: 0 14px 10px; }
  .ps .sign .line { border-top: 1px solid #1B2430; padding-top: 4px; width: 80%; }
  .ps .signrow td { border-left: none; border-right: none; border-bottom: none; }
  .ps .foot { border: none; border-top: 1px solid #1B2430; text-align: center; font-size: 10px; color: #5B6675; padding: 7px; }
  .paidtxt { color: #1E8A4C; font-weight: bold; }
  .pendingtxt { color: #B7791F; font-weight: bold; }
`;

function page(title: string, body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

export function payslipHtml(row: PayrollRow, companyName: string, companyAddress: string | null = null): string {
  const daily = row.payType === "DAILY";
  const [y, m] = row.month.split("-").map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const period = `1 ${monthShort(row.month)} – ${lastDay} ${monthShort(row.month)}`;
  const monthly = row.monthlySalaryPaise;
  // On a monthly salary the full month is the earning and the unpaid days come off as "loss of pay", as on a standard payslip.
  const lop = daily ? 0 : Math.max(0, monthly - row.grossPaise);
  const lopDays = Math.max(0, row.daysInMonth - row.daysPaid);
  const earnings: [string, number][] = daily ? [[`Wages (${paidDays(row)})`, row.grossPaise]] : [["Basic salary", monthly]];
  const deductions: [string, number][] = [];
  if (!daily) deductions.push([`Loss of pay (${lopDays} day${lopDays === 1 ? "" : "s"})`, lop]);
  deductions.push(["Advance recovery", row.advanceDeductedPaise]);
  const totalEarn = earnings.reduce((t, [, v]) => t + v, 0);
  const totalDed = deductions.reduce((t, [, v]) => t + v, 0);
  const rows = Math.max(earnings.length, deductions.length);
  const inr = (p: number) => esc(formatInr(p).replace("₹", ""));
  const body = (i: number) => {
    const e = earnings[i];
    const dd = deductions[i];
    return `<tr><td>${e ? esc(e[0]) : "&nbsp;"}</td><td class="n">${e ? inr(e[1]) : ""}</td><td>${dd ? esc(dd[0]) : ""}</td><td class="n">${dd ? inr(dd[1]) : ""}</td></tr>`;
  };
  const pair = (k1: string, v1: string, k2: string, v2: string) =>
    `<tr><td class="k">${esc(k1)}</td><td class="v">${v1}</td><td class="k">${esc(k2)}</td><td class="v">${v2}</td></tr>`;
  const status = row.payslipStatus === "PAID" ? `<span class="paidtxt">Paid</span>` : `<span class="pendingtxt">Not paid yet</span>`;
  const html = `
    <div class="ps">
      <div class="brand"><table><tr>
        <td style="width:140px"><img class="logo" src="${LOGO_DATA_URI}" alt="" /></td>
        <td><div class="coname">${esc(companyName)}</div>${companyAddress ? `<div class="coaddr">${esc(companyAddress)}</div>` : ""}</td>
      </tr></table></div>
      <table><tr><td class="titleband">Payslip for the month of ${esc(monthLabel(row.month))}</td></tr></table>
      <table>
        ${pair("Employee name", esc(row.name), "Employee ID", esc(row.employeeCode))}
        ${pair("Designation", esc(row.designation), "Department / site", esc(row.team ?? "—"))}
        ${pair("Date of joining", esc(formatDate(row.joinedOn)), "Pay period", esc(period) + " " + y)}
        ${pair("Bank name", esc(row.bankName ?? "—"), "Bank A/C no.", esc(row.bankAccountMasked ?? "—"))}
        ${pair("PAN", esc(row.panMasked ?? "—"), "Pay type", daily ? "Daily wage" : "Monthly salary")}
        ${pair("Days in month", String(row.daysInMonth), "Days paid", daily ? esc(String(row.daysPaid)) : esc(`${row.daysPaid}`))}
        ${pair("Present / Absent / Leave", `${row.presentCount} / ${row.absentCount} / ${row.leaveCount}`, "Loss of pay days", String(lopDays))}
        ${pair("Payment status", status, "Paid on", row.paidAt ? esc(formatDate(row.paidAt.slice(0, 10))) : "—")}
      </table>
      <table class="money">
        <tr><th style="width:32%">Earnings</th><th class="n" style="width:18%">Amount (₹)</th><th style="width:32%">Deductions</th><th class="n" style="width:18%">Amount (₹)</th></tr>
        ${Array.from({ length: Math.max(rows, 3) }, (_, i) => body(i)).join("")}
        <tr class="totals"><td>Total earnings</td><td class="n">${inr(totalEarn)}</td><td>Total deductions</td><td class="n">${inr(totalDed)}</td></tr>
        <tr class="netrow"><td colspan="3">Net pay (total earnings − total deductions)</td><td class="n">₹ ${inr(row.netPaise)}</td></tr>
        <tr class="words"><td colspan="4"><b>Net pay in words:</b> ${esc(amountInWords(row.netPaise))}</td></tr>
      </table>
      <table class="sign"><tr><td><div class="line">Employee signature</div></td><td><div class="line">Authorised signatory</div></td></tr></table>
      <div class="foot">This is a computer-generated payslip. ${daily ? "Wages = wage per day × days paid." : "Loss of pay = monthly salary × unpaid days ÷ days in the month."}</div>
    </div>`;
  return page(`Payslip ${row.name} ${row.month}`, html);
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
    <img class="logo" src="${LOGO_DATA_URI}" alt="${esc(report.companyName)}" />
    <div class="sub" style="margin-top:10px">${esc(report.companyName)} · Salary report for ${esc(monthLabel(report.month))}</div>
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
