// Shapes returned by the API. Money is always integer paise; dates are "YYYY-MM-DD".

// MONTHLY staff get a fixed salary pro-rated by days present; DAILY staff get a day rate for each day worked.
export type PayType = "MONTHLY" | "DAILY";

// The pay fields carried wherever a person's pay is shown. The amount that does not apply is 0.
export interface PayTerms {
  payType: PayType;
  monthlySalaryPaise: number;
  dailyWagePaise: number;
}

export interface StaffMember {
  id: string;
  name: string;
  mobile: string;
  status: "ACTIVE" | "INACTIVE";
  employeeCode: string;
  designation: string;
  teamId: string | null;
  team: string | null;
  payType: PayType;
  monthlySalaryPaise: number;
  dailyWagePaise: number;
  joinedOn: string;
  address: string | null;
  isSubAdmin: boolean;
  // Admin only. Only masked values ever arrive with the staff list and profile; the full numbers come from /staff/:id/sensitive.
  bank: { holderName: string | null; bankName: string | null; ifsc: string | null; accountMasked: string } | null;
  aadhaarMasked: string | null;
  panMasked: string | null;
}

export interface StaffList {
  items: StaffMember[];
  counts: { all: number; active: number; inactive: number };
}

export interface Team {
  id: string;
  name: string;
  staffCount: number;
}

export type StaffStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export interface StaffInput {
  name: string;
  mobile: string;
  designation: string;
  teamId: string | null;
  payType: PayType;
  monthlySalaryPaise: number;
  dailyWagePaise: number;
  joinedOn: string;
  address: string | null;
  // Optional bank and ID details. Left out = unchanged (when editing), null = remove, a value = save.
  bank?: { holderName?: string; bankName?: string | null; accountNumber?: string; ifsc?: string } | null;
  aadhaar?: string | null;
  pan?: string | null;
}

export interface StaffSensitive {
  bank: { holderName: string | null; bankName: string | null; ifsc: string | null; accountNumber: string } | null;
  aadhaar: string | null;
  pan: string | null;
}

// ---------- Attendance and leave ----------

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LEAVE";

export interface AttendanceCounts {
  present: number;
  absent: number;
  leave: number;
}

// One person's row in the admin's attendance list. status null = not marked yet.
export interface AttendanceRow {
  userId: string;
  name: string;
  designation: string;
  team: string | null;
  status: AttendanceStatus | null;
  checkInAt: string | null;
  checkOutAt: string | null;
  hasPhotos: boolean;
  hasLocation: boolean;
  markedByAdmin: boolean; // the admin set this by hand and the person did not check in
  autoAbsent: boolean; // nobody marked it: the person did not check in and the app marked the day absent
  markedByName: string | null; // who set a hand-marked day (the admin or a sub admin)
  markedBySubAdmin: boolean;
}

export interface AttendanceDay {
  date: string;
  today: string; // the company's "today", from the server
  items: AttendanceRow[];
  counts: AttendanceCounts & { notMarked: number; total: number };
}

export interface AttendanceRecord {
  date: string;
  status: AttendanceStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
  markedByAdmin: boolean;
  autoAbsent: boolean;
}

// One side of a day (check-in or check-out): when, the selfie and where it was taken.
export interface AttendancePunch {
  at: string;
  photo: string | null; // base64 JPEG; null once deleted after the retention period
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  place: string | null;
}

export interface AttendancePhotos {
  date: string;
  name: string | null;
  in: AttendancePunch | null;
  out: AttendancePunch | null;
  retentionDays: number;
}

export interface MyToday {
  date: string;
  record: AttendanceRecord | null;
}

export interface MyMonth {
  month: string; // "YYYY-MM"
  today: string;
  days: AttendanceRecord[];
  counts: AttendanceCounts;
  percent: number | null;
}

export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface LeaveRequest {
  id: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string | null;
  status: RequestStatus;
  createdAt: string;
}

export interface AdminLeaveItem extends LeaveRequest {
  userId: string;
  name: string;
  designation: string;
}

// Staff profile for the admin: the details plus this month's attendance and the current week.
export interface StaffDetail extends StaffMember {
  advanceDuePaise: number;
  location: { position: MapPosition | null };
  attendance: {
    percent: number | null;
    counts: AttendanceCounts;
    today: string;
    week: { date: string; status: AttendanceStatus | null }[];
  };
}

// ---------- Advances and ledger (all money in paise) ----------

export interface AdvanceRequest {
  id: string;
  amountPaise: number;
  reason: string | null;
  status: RequestStatus;
  createdAt: string;
  decidedAt: string | null;
}

export interface AdminAdvanceItem extends AdvanceRequest {
  userId: string;
  name: string;
  designation: string;
  payType: PayType;
  monthlySalaryPaise: number;
  dailyWagePaise: number;
  advanceDuePaise: number;
}

export type LedgerType = "ADVANCE_GIVEN" | "ADVANCE_REPAID" | "SALARY_PAID" | "ADJUSTMENT";

export interface LedgerEntry {
  id: string;
  type: LedgerType;
  amountPaise: number;
  date: string;
  note: string | null;
  fromRequest: boolean;
  fromSalary: boolean;
  createdAt: string;
}

export interface LedgerPerson {
  userId: string;
  name: string;
  designation: string;
  team: string | null;
  status: "ACTIVE" | "INACTIVE";
  advanceDuePaise: number;
}

export interface LedgerSummary {
  totalDuePaise: number;
  givenThisMonthPaise: number;
  repaidThisMonthPaise: number;
  pendingRequests: number;
  people: LedgerPerson[];
}

export interface PersonLedger {
  userId: string;
  name: string;
  designation: string;
  status: "ACTIVE" | "INACTIVE";
  advanceDuePaise: number;
  entries: LedgerEntry[];
}

export interface MyLedger {
  advanceDuePaise: number;
  entries: LedgerEntry[];
}

export interface LedgerEntryInput {
  userId: string;
  type: "ADVANCE_GIVEN" | "ADVANCE_REPAID";
  amountPaise: number;
  date?: string;
  note?: string | null;
}

// ---------- Salary (all money in paise) ----------

export interface PayrollRow {
  userId: string;
  name: string;
  designation: string;
  team: string | null;
  employeeCode: string;
  joinedOn: string; // YYYY-MM-DD
  bankName: string | null;
  bankAccountMasked: string | null;
  panMasked: string | null;
  status: "ACTIVE" | "INACTIVE";
  month: string; // "2026-12"
  daysInMonth: number;
  payType: PayType;
  monthlySalaryPaise: number;
  dailyWagePaise: number;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
  unmarkedCount: number;
  daysPaid: number;
  grossPaise: number;
  advanceDuePaise: number;
  advanceDeductedPaise: number;
  netPaise: number; // the salary after the advance. Expenses are separate.
  expensesPaise: number; // approved expense claims paid with this salary (or that would be added now)
  expenseCount: number;
  totalPayablePaise: number; // netPaise + expensesPaise: what the person is handed
  payslipStatus: "PAID" | "PENDING";
  paidAt: string | null;
}

export interface PayrollReport {
  month: string;
  today: string;
  daysInMonth: number;
  ended: boolean;
  companyName: string;
  companyAddress: string | null;
  totals: {
    grossPaise: number;
    advanceDeductedPaise: number;
    netPaise: number;
    paidCount: number;
    pendingCount: number;
    expensesPaise: number;
    netPendingPaise: number;
  };
  items: PayrollRow[];
}

export interface PayrollDetail {
  row: PayrollRow;
  ended: boolean;
  companyName: string;
  companyAddress: string | null;
}

export interface MySalary {
  month: string;
  today: string;
  estimate: PayrollRow | null;
  payslips: { month: string; grossPaise: number; advanceDeductedPaise: number; netPaise: number; expensesAddedPaise: number; paidAt: string }[];
}

export interface PayslipDoc {
  row: PayrollRow;
  companyName: string;
  companyAddress: string | null;
}

// ---------- Expenses (all money in paise) ----------

export type ExpenseCategory = "TRAVEL" | "MATERIAL" | "FOOD" | "HOTEL" | "MISC";

export type ExpenseStage = "WITH_SUB_ADMIN" | "WITH_ADMIN" | "APPROVED" | "REJECTED";

export interface Expense {
  id: string;
  stage: ExpenseStage;
  rejectedBy: "ADMIN" | "SUB_ADMIN" | null;
  paidOn: string | null; // null on an approved claim = not paid yet
  paidAt: string | null; // the exact time it was paid
  checkedAt: string | null; // the exact time the sub admin gave the first approval
  salaryMonth: string | null; // paid together with that month's salary ("Added to salary")
  editable: boolean; // the claimant can still change it: nobody has approved or decided it
  hasReceipt: boolean; // false only for claims made before receipts were required, or whose receipt was cleared after a year
  category: ExpenseCategory;
  amountPaise: number;
  date: string;
  note: string;
  status: RequestStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ReceiptImage {
  image: string; // base64 JPEG
  retentionDays: number;
}

export interface MyExpenses {
  month: string;
  approvedThisMonthPaise: number;
  paidThisMonthPaise: number; // the part of this month's approved claims already paid out
  toReceivePaise: number; // approved but not paid yet, from any month
  pendingPaise: number;
  items: (Expense & { checkedByName: string | null })[];
}

export interface AdminExpense extends Expense {
  userId: string;
  name: string;
  designation: string;
}

// A claim in the admin's lists also says which sub admin approved it first, if one did.
export interface ReviewedExpense extends AdminExpense {
  checkedByName: string | null;
}

export interface Approvals {
  waiting: AdminExpense[];
  checked: AdminExpense[];
}

export interface ApprovalSummary {
  isSubAdmin: boolean;
  waitingCount: number;
}

export interface ExpenseOverview {
  month: string;
  from: string; // the dates the totals and the paid list cover
  to: string;
  custom: boolean; // true when a date range was chosen, so every list follows it
  pendingCount: number;
  totals: { approvedPaise: number; paidPaise: number; pendingInMonthPaise: number; rejectedPaise: number };
  byCategory: { category: ExpenseCategory; approvedPaise: number; count: number }[];
  toPayPaise: number;
  toPay: ReviewedExpense[]; // approved, not yet paid, from any month
  pending: ReviewedExpense[];
  decided: ReviewedExpense[];
}

// One person's approved claims for a month: the expense slip.
export interface ExpenseStatement {
  month: string;
  companyName: string;
  companyAddress: string | null;
  employee: { name: string; employeeCode: string; designation: string; team: string | null; joinedOn: string };
  items: { id: string; date: string; category: ExpenseCategory; note: string; amountPaise: number; paidOn: string | null; salaryMonth: string | null }[];
  totals: { totalPaise: number; paidPaise: number; unpaidPaise: number; notIncludedCount: number };
}

// ---------- Location ----------

export interface MapPosition {
  lat: number;
  lng: number;
  at: string; // ISO timestamp of the fix
  source: "ping" | "check-in";
  accuracyM: number | null;
}

export interface LocationItem {
  userId: string;
  name: string;
  designation: string;
  team: string | null;
  mobile: string;
  attendance: AttendanceStatus | null;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  position: MapPosition | null;
}

export interface LocationOverview {
  today: string;
  counts: { total: number; atWork: number; onMap: number };
  items: LocationItem[];
}

// ---------- Notifications ----------

export type NotificationKind =
  | "LEAVE_REQUESTED"
  | "ADVANCE_REQUESTED"
  | "EXPENSE_REQUESTED"
  | "LEAVE_DECIDED"
  | "ADVANCE_DECIDED"
  | "EXPENSE_DECIDED"
  | "EXPENSE_PAID"
  | "SALARY_PAID"
  | "TASK_ASSIGNED"
  | "TASK_DONE"
  | "HOLIDAY_ADDED"
  | "ABSENT_MARKED"
  | "ATTENDANCE_CHANGED"
  | "GENERAL";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationList {
  unreadCount: number;
  items: AppNotification[];
}

// ---------- Admin dashboard ----------

export interface DashboardAttendance {
  total: number;
  present: number;
  absent: number;
  leave: number;
  notMarked: number;
}

export interface WaitingItem {
  kind: "LEAVE" | "ADVANCE" | "EXPENSE";
  id: string;
  name: string;
  summary: string;
  createdAt: string;
}

export interface Dashboard {
  today: string;
  attendance: DashboardAttendance;
  advancesDuePaise: number;
  expensesThisMonthPaise: number;
  pending: { leave: number; advances: number; expenses: number; total: number };
  waiting: WaitingItem[];
  salary: { month: string; unpaidCount: number; totalCount: number; unpaidNetPaise: number };
  tasks: { open: number; overdue: number };
  holidayToday: string | null;
}

// ---------- Tasks ----------

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string | null;
  overdue: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface AdminTask extends Task {
  assigneeId: string;
  name: string;
  designation: string;
}

export interface AdminTaskList {
  today: string;
  counts: { open: number; overdue: number; done: number };
  items: AdminTask[];
}

export interface MyTasks {
  today: string;
  counts: { open: number; overdue: number };
  open: Task[];
  done: Task[];
}

// ---------- Holidays ----------

export interface Holiday {
  id: string;
  date: string;
  name: string;
}

export interface HolidayList {
  today: string;
  year: number;
  items: Holiday[];
  upcoming: Holiday[];
}
