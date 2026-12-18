import type { PayTerms } from "../../api/types";
import { formatInr } from "../../lib/format";

// How a person's pay is written around the app: "₹700 per day" or "₹18,000 per month".
export const payRate = (p: PayTerms) => (p.payType === "DAILY" ? `${formatInr(p.dailyWagePaise)} per day` : `${formatInr(p.monthlySalaryPaise)} per month`);

// The days a month's pay is based on: "22 days × ₹700" for daily wage, "22 of 30 days" for monthly.
export const paidDays = (r: PayTerms & { daysPaid: number; daysInMonth: number }) =>
  r.payType === "DAILY"
    ? `${r.daysPaid} day${r.daysPaid === 1 ? "" : "s"} × ${formatInr(r.dailyWagePaise)}`
    : `${r.daysPaid} of ${r.daysInMonth} days`;
