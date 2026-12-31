import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { ExpenseStatement, PayrollReport, PayrollRow } from "../../api/types";
import { CATEGORY_META } from "../expenses/categories";
import { formatDate, formatDateTime, monthLabel } from "../../lib/date";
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
  .ps .prov { text-align: center; font-weight: bold; font-size: 11px; color: #8A5A00; background: #FFF4DB; padding: 6px; }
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

function payslipBlock(row: PayrollRow, companyName: string, companyAddress: string | null): string {
  const daily = row.payType === "DAILY";
  const provisional = row.payslipStatus !== "PAID";
  const [y, m] = row.month.split("-").map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const period = `1 ${monthShort(row.month)} – ${lastDay} ${monthShort(row.month)}`;
  const monthly = row.monthlySalaryPaise;
  // On a monthly salary the full month is the earning and the unpaid days come off as "loss of pay", as on a standard payslip.
  const lop = daily ? 0 : Math.max(0, monthly - row.grossPaise);
  const lopDays = Math.max(0, row.daysInMonth - row.daysPaid);
  const earnings: [string, number][] = daily ? [[`Wages (${paidDays(row)})`, row.grossPaise]] : [["Basic salary", monthly]];
  // Approved expense claims paid together with the salary.
  if (row.expensesPaise > 0) earnings.push([`Expense reimbursement (${row.expenseCount} claim${row.expenseCount === 1 ? "" : "s"})`, row.expensesPaise]);
  const deductions: [string, number][] = [];
  if (!daily) deductions.push([provisional ? `Days not paid or not marked yet (${lopDays})` : `Loss of pay (${lopDays} day${lopDays === 1 ? "" : "s"})`, lop]);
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
      <table><tr><td class="titleband">${provisional ? "Provisional payslip" : "Payslip"} for the month of ${esc(monthLabel(row.month))}</td></tr></table>
      ${provisional ? `<div class="prov">ESTIMATE: worked out from the attendance marked so far. The salary has not been paid yet, so these figures can still change.</div>` : ""}
      <table>
        ${pair("Employee name", esc(row.name), "Employee ID", esc(row.employeeCode))}
        ${pair("Designation", esc(row.designation), "Department / site", esc(row.team ?? "—"))}
        ${pair("Date of joining", esc(formatDate(row.joinedOn)), "Pay period", esc(period) + " " + y)}
        ${pair("Bank name", esc(row.bankName ?? "—"), "Bank A/C no.", esc(row.bankAccountMasked ?? "—"))}
        ${pair("PAN", esc(row.panMasked ?? "—"), "Pay type", daily ? "Daily wage" : "Monthly salary")}
        ${pair("Days in month", String(row.daysInMonth), "Days paid", daily ? esc(String(row.daysPaid)) : esc(`${row.daysPaid}`))}
        ${pair("Present / Absent / Leave", `${row.presentCount} / ${row.absentCount} / ${row.leaveCount}`, "Loss of pay days", String(lopDays))}
        ${pair("Payment status", status, "Paid on", row.paidAt ? esc(formatDateTime(row.paidAt)) : "—")}
      </table>
      <table class="money">
        <tr><th style="width:32%">Earnings</th><th class="n" style="width:18%">Amount (₹)</th><th style="width:32%">Deductions</th><th class="n" style="width:18%">Amount (₹)</th></tr>
        ${Array.from({ length: Math.max(rows, 3) }, (_, i) => body(i)).join("")}
        <tr class="totals"><td>Total earnings</td><td class="n">${inr(totalEarn)}</td><td>Total deductions</td><td class="n">${inr(totalDed)}</td></tr>
        <tr class="netrow"><td colspan="3">${provisional ? "Estimated net pay" : "Net pay"} (total earnings − total deductions)</td><td class="n">₹ ${inr(totalEarn - totalDed)}</td></tr>
        <tr class="words"><td colspan="4"><b>Net pay in words:</b> ${esc(amountInWords(totalEarn - totalDed))}</td></tr>
      </table>
      <table class="sign"><tr><td><div class="line">Employee signature</div></td><td><div class="line">Authorised signatory</div></td></tr></table>
      <div class="foot">${provisional ? "This is a provisional, computer-generated statement and not a final payslip. " : "This is a computer-generated payslip. "}${daily ? "Wages = wage per day × days paid." : "Loss of pay = monthly salary × unpaid days ÷ days in the month."}</div>
    </div>`;
  return html;
}

export function payslipHtml(row: PayrollRow, companyName: string, companyAddress: string | null = null): string {
  return page(`Payslip ${row.name} ${row.month}`, payslipBlock(row, companyName, companyAddress));
}


const brandBlock = (name: string, address: string | null) => `
  <div class="brand"><table><tr>
    <td style="width:140px"><img class="logo" src="${LOGO_DATA_URI}" alt="" /></td>
    <td><div class="coname">${esc(name)}</div>${address ? `<div class="coaddr">${esc(address)}</div>` : ""}</td>
  </tr></table></div>`;

const inrPlain = (p: number) => esc(formatInr(p).replace("₹", ""));

function expenseBlock(doc: ExpenseStatement): string {
  const e = doc.employee;
  const rows = doc.items
    .map(
      (it, i) => `<tr><td class="n" style="width:6%">${i + 1}</td><td style="width:14%">${esc(formatDate(it.date))}</td><td style="width:14%">${esc(CATEGORY_META[it.category].label)}</td><td>${esc(it.note)}</td><td style="width:16%">${it.paidOn ? `<span class="paidtxt">${it.salaryMonth ? "Added to salary" : "Paid " + esc(formatDate(it.paidOn))}</span>` : `<span class="pendingtxt">Not paid yet</span>`}</td><td class="n" style="width:16%">${inrPlain(it.amountPaise)}</td></tr>`,
    )
    .join("");
  const empty = doc.items.length === 0 ? `<tr><td colspan="6" style="text-align:center;padding:18px">No approved expense claims for this month.</td></tr>` : "";
  const t = doc.totals;
  return `
    <div class="ps">
      ${brandBlock(doc.companyName, doc.companyAddress)}
      <table><tr><td class="titleband">Expense statement for the month of ${esc(monthLabel(doc.month))}</td></tr></table>
      <table>
        <tr><td class="k">Employee name</td><td class="v">${esc(e.name)}</td><td class="k">Employee ID</td><td class="v">${esc(e.employeeCode)}</td></tr>
        <tr><td class="k">Designation</td><td class="v">${esc(e.designation)}</td><td class="k">Department / site</td><td class="v">${esc(e.team ?? "—")}</td></tr>
      </table>
      <table class="money">
        <tr><th class="n">#</th><th>Date</th><th>Category</th><th>Description</th><th>Status</th><th class="n">Amount (₹)</th></tr>
        ${rows}${empty}
        <tr class="totals"><td colspan="5">Total approved expenses</td><td class="n">${inrPlain(t.totalPaise)}</td></tr>
        <tr><td colspan="5">Already paid to the employee</td><td class="n">${inrPlain(t.paidPaise)}</td></tr>
        <tr class="netrow"><td colspan="5">Still to be paid</td><td class="n">₹ ${inrPlain(t.unpaidPaise)}</td></tr>
        <tr class="words"><td colspan="6"><b>Total in words:</b> ${esc(amountInWords(t.totalPaise))}</td></tr>
      </table>
      <table class="sign"><tr><td><div class="line">Employee signature</div></td><td><div class="line">Authorised signatory</div></td></tr></table>
      <div class="foot">Only approved claims are listed${t.notIncludedCount > 0 ? `; ${t.notIncludedCount} waiting or rejected claim${t.notIncludedCount === 1 ? " is" : "s are"} not included` : ""}. This is a computer-generated statement.</div>
    </div>`;
}

export function expenseSlipHtml(doc: ExpenseStatement): string {
  return page(`Expense statement ${doc.employee.name} ${doc.month}`, expenseBlock(doc));
}

// The salary slip and the expense statement in one document, one page each, then a page that adds them up.
export function combinedHtml(row: PayrollRow, doc: ExpenseStatement): string {
  const t = doc.totals;
  const salaryPaid = row.payslipStatus === "PAID" ? row.netPaise : 0;
  const salaryYet = row.netPaise - salaryPaid;
  const netForMonth = row.netPaise + t.totalPaise; // the net salary plus every approved expense
  const yetToPay = salaryYet + t.unpaidPaise; // what is still owed to the person
  const line = (label: string, p: number, cls = "") => `<tr class="${cls}"><td>${esc(label)}</td><td class="n">${inrPlain(p)}</td></tr>`;
  const section = (label: string) => `<tr><th colspan="2">${esc(label)}</th></tr>`;
  const summary = `
    <div class="ps">
      ${brandBlock(doc.companyName, doc.companyAddress)}
      <table><tr><td class="titleband">Summary for the month of ${esc(monthLabel(row.month))}</td></tr></table>
      <table>
        <tr><td class="k">Employee name</td><td class="v">${esc(row.name)}</td><td class="k">Employee ID</td><td class="v">${esc(row.employeeCode)}</td></tr>
        <tr><td class="k">Designation</td><td class="v">${esc(row.designation)}</td><td class="k">Department / site</td><td class="v">${esc(row.team ?? "—")}</td></tr>
      </table>
      <table class="money">
        ${section("Salary")}
        ${line("Total salary (earned for the month)", row.grossPaise)}
        ${line("Advance given (deducted from salary)", row.advanceDeductedPaise)}
        ${line("Net salary", row.netPaise, "totals")}
        ${line("Salary paid", salaryPaid)}
        ${line("Salary yet to be paid", salaryYet)}
        ${section("Expenses")}
        ${line(`Total expenses (${doc.items.length} approved claim${doc.items.length === 1 ? "" : "s"})`, t.totalPaise, "totals")}
        ${line("Expenses paid", t.paidPaise)}
        ${line("Expenses yet to be paid", t.unpaidPaise)}
        ${section("Net")}
        ${line("Net for the month (net salary + total expenses)", netForMonth, "totals")}
        <tr class="netrow"><td>Total yet to be paid (salary + expenses)</td><td class="n">₹ ${inrPlain(yetToPay)}</td></tr>
        <tr class="words"><td colspan="2"><b>Yet to be paid, in words:</b> ${esc(amountInWords(yetToPay))}</td></tr>
      </table>
      <table class="sign"><tr><td><div class="line">Employee signature</div></td><td><div class="line">Authorised signatory</div></td></tr></table>
      <div class="foot">Pages: 1 salary slip, 2 expense statement, 3 summary. Computer-generated.</div>
    </div>`;
  const gap = '<div style="page-break-after: always; height: 1px"></div>';
  return page(`Salary and expenses ${row.name} ${row.month}`, payslipBlock(row, doc.companyName, doc.companyAddress) + gap + expenseBlock(doc) + gap + summary);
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
// expo-print on the web prints the whole screen and ignores the HTML, so the slip is put in its own hidden frame and that frame is printed.
function printHtmlOnWeb(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    frame.onload = () => {
      try {
        const w = frame.contentWindow;
        if (!w) throw new Error("Could not open the print view.");
        w.focus();
        w.print();
        resolve();
      } catch (e) {
        reject(e instanceof Error ? e : new Error("Could not open the print view."));
      }
      setTimeout(() => frame.remove(), 60_000);
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}

export async function sharePdf(html: string, dialogTitle: string): Promise<void> {
  if (Platform.OS === "web") {
    await printHtmlOnWeb(html);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4 at 72 dpi; long reports run on to more pages
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this device.");
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle, UTI: "com.adobe.pdf" });
}
