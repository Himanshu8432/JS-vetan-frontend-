import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Approvals, ApprovalSummary, Expense, ExpenseCategory, ExpenseOverview, ExpenseStatement, MyExpenses, ReceiptImage } from "./types";

// The expense slip for one month. Not cached: it is fetched when the person asks to download.
export const fetchMyExpenseStatement = (month: string) => api<ExpenseStatement>(`/me/expense-statement/${month}`);
export const fetchExpenseStatement = (month: string, userId: string) => api<ExpenseStatement>(`/expenses/statement/${month}/${userId}`);

// A decision or a new claim changes the admin overview, the staff list and the dashboard figures.
function useRefreshExpenses() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["expenses"] });
}

// ---------- Admin ----------

export interface ExpenseFilter {
  month: string;
  userId?: string;
  from?: string; // with `to`: a range of expense dates, used instead of the month
  to?: string;
}

export function useExpenseOverview(f: ExpenseFilter) {
  const query = new URLSearchParams(f.from && f.to ? { from: f.from, to: f.to } : { month: f.month });
  if (f.userId) query.set("userId", f.userId);
  return useQuery({
    queryKey: ["expenses", "admin", query.toString()],
    queryFn: () => api<ExpenseOverview>(`/expenses?${query.toString()}`),
    placeholderData: keepPreviousData,
  });
}

export function useDecideExpense() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (v: { id: string; decision: "APPROVED" | "REJECTED"; note?: string | null }) =>
      api<Expense>(`/expenses/${v.id}/decision`, { method: "POST", body: JSON.stringify({ decision: v.decision, note: v.note ?? null }) }),
    onSettled: done,
  });
}

export function usePayExpenses() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (ids: string[]) => api<{ paidCount: number; paidPaise: number }>("/expenses/pay", { method: "POST", body: JSON.stringify({ ids }) }),
    onSettled: done,
  });
}

// Lines claims up to be paid with the person's salary. They are paid when that salary is marked as paid.
export function useAddExpensesToSalary() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (ids: string[]) => api<{ count: number; totalPaise: number }>("/expenses/add-to-salary", { method: "POST", body: JSON.stringify({ ids }) }),
    onSettled: done,
  });
}

export function useRemoveExpenseFromSalary() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/expenses/${id}/remove-from-salary`, { method: "POST" }),
    onSettled: done,
  });
}

export function useUnpayExpense() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/expenses/${id}/unpay`, { method: "POST" }),
    onSettled: done,
  });
}

// The receipt photo. Fetched only when someone opens it; a receipt never changes, so it is kept while the app is open.
export function useReceipt(id: string) {
  return useQuery({ queryKey: ["receipt", id], queryFn: () => api<ReceiptImage>(`/expenses/${id}/receipt`), staleTime: Infinity, retry: false });
}

// ---------- Sub admin ----------

// Asked by every staff member: it decides whether the approvals card is shown at all.
export function useApprovalSummary() {
  return useQuery({ queryKey: ["expenses", "approvals", "summary"], queryFn: () => api<ApprovalSummary>("/me/approvals/summary"), refetchInterval: 60_000 });
}

export function useApprovals() {
  return useQuery({ queryKey: ["expenses", "approvals", "list"], queryFn: () => api<Approvals>("/me/approvals"), refetchInterval: 60_000 });
}

export function useCheckExpense() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (v: { id: string; decision: "APPROVED" | "REJECTED"; note?: string | null }) =>
      api<Expense>(`/me/approvals/${v.id}/decision`, { method: "POST", body: JSON.stringify({ decision: v.decision, note: v.note ?? null }) }),
    onSettled: done,
  });
}

// ---------- Staff (own data) ----------

export function useMyExpenses() {
  // Someone else moves a claim along, so ask again now and then.
  return useQuery({ queryKey: ["expenses", "me"], queryFn: () => api<MyExpenses>("/me/expenses"), refetchInterval: 30_000 });
}

export function useCreateExpense() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (v: { category: ExpenseCategory; amountPaise: number; date: string; note: string; receipt: string }) =>
      api<Expense>("/me/expenses", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: done,
  });
}

export function useUpdateExpense() {
  const done = useRefreshExpenses();
  return useMutation({
    // receipt is left out to keep the one already saved
    mutationFn: (v: { id: string; category: ExpenseCategory; amountPaise: number; date: string; note: string; receipt?: string }) => {
      const { id, ...body } = v;
      return api<Expense>(`/me/expenses/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    },
    onSuccess: done,
  });
}

export function useCancelExpense() {
  const done = useRefreshExpenses();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/me/expenses/${id}`, { method: "DELETE" }),
    onSuccess: done,
  });
}

// ---------- Admin settings ----------

// The most claims one person may submit in a day.
export function useExpenseSettings() {
  return useQuery({ queryKey: ["expenses", "settings"], queryFn: () => api<{ dailyLimit: number }>("/expenses/settings") });
}

export function useUpdateExpenseSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dailyLimit: number) => api<{ dailyLimit: number }>("/expenses/settings", { method: "PATCH", body: JSON.stringify({ dailyLimit }) }),
    onSuccess: (data) => qc.setQueryData(["expenses", "settings"], data),
  });
}
