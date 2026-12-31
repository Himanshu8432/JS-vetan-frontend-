// Calendar dates travel as "YYYY-MM-DD" strings, never as Date objects, so time zones cannot shift them.
// All date math below runs in UTC on those strings. Only formatTime() looks at the phone's local clock.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toIsoLocal(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// The phone's idea of today. For anything that matters, use the "today" the server sends back instead.
export function todayIso(): string {
  return toIsoLocal(new Date());
}

export function isoToLocalDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

export function isValidIso(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toIsoLocal(isoToLocalDate(iso)) === iso;
}

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function addDays(iso: string, n: number): string {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  return Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);
}

export function dayOfMonth(iso: string): number {
  return Number(iso.slice(8, 10));
}

// "Sun" ... "Sat"
export function weekdayShort(iso: string): string {
  return WEEKDAYS[utc(iso).getUTCDay()]!;
}

// "2024-03-14" -> "14 Mar 2024"
export function formatDate(iso: string): string {
  if (!isValidIso(iso)) return iso;
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

// "2026-09-02" -> "Wed, 2 Sep"
export function formatDayLong(iso: string): string {
  if (!isValidIso(iso)) return iso;
  return `${weekdayShort(iso)}, ${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
}

// "2026-09" -> "September 2026"
export function monthLabel(month: string): string {
  return `${MONTHS_LONG[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

export function shiftMonth(month: string, n: number): string {
  const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export function daysInMonth(month: string): number {
  return new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
}

// Weekday of the 1st, Sunday = 0, for laying out a calendar grid.
export function firstWeekdaySun0(month: string): number {
  return utc(`${month}-01`).getUTCDay();
}

// An ISO timestamp -> "14 Mar 2026, 9:14 AM" in the phone's local time.
export function formatDateTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${formatTime(isoTimestamp)}`;
}

// An ISO timestamp -> "9:14 AM" in the phone's local time.
export function formatTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}
