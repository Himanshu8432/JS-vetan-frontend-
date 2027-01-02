import type { Href } from "expo-router";
import type { NotificationKind } from "../../api/types";

// Where tapping a notification goes. The server only says what happened; the app decides which screen shows it.
export function destinationFor(kind: NotificationKind, role: "ADMIN" | "STAFF" | undefined): Href | null {
  switch (kind) {
    case "LEAVE_REQUESTED":
      return "/attendance/leave";
    case "ADVANCE_REQUESTED":
      return "/ledger/advances";
    case "EXPENSE_REQUESTED":
      return role === "STAFF" ? "/approvals" : "/more/expenses"; // staff only get these as a sub admin
    case "LEAVE_DECIDED":
      return "/leave";
    case "ADVANCE_DECIDED":
      return "/advance";
    case "EXPENSE_DECIDED":
    case "EXPENSE_PAID":
      return "/expenses";
    case "SALARY_PAID":
      return "/salary";
    case "TASK_ASSIGNED":
      return "/tasks";
    case "TASK_DONE":
      return "/more/tasks";
    case "ABSENT_MARKED":
      return "/attendance";
    case "ATTENDANCE_CHANGED":
      return "/attendance"; // only the admin gets these
    case "HOLIDAY_ADDED":
      return "/holidays";
    default:
      return null;
  }
}

export const KIND_ICON: Record<NotificationKind, "mail-unread-outline" | "wallet-outline" | "receipt-outline" | "cash-outline" | "checkbox-outline" | "sunny-outline" | "notifications-outline"> = {
  LEAVE_REQUESTED: "mail-unread-outline",
  LEAVE_DECIDED: "mail-unread-outline",
  ADVANCE_REQUESTED: "wallet-outline",
  ADVANCE_DECIDED: "wallet-outline",
  EXPENSE_REQUESTED: "receipt-outline",
  EXPENSE_DECIDED: "receipt-outline",
  EXPENSE_PAID: "cash-outline",
  SALARY_PAID: "cash-outline",
  TASK_ASSIGNED: "checkbox-outline",
  TASK_DONE: "checkbox-outline",
  HOLIDAY_ADDED: "sunny-outline",
  ABSENT_MARKED: "notifications-outline",
  ATTENDANCE_CHANGED: "notifications-outline",
  GENERAL: "notifications-outline",
};
