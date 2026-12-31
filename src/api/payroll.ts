import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { MySalary, PayrollDetail, PayrollReport, PayrollRow, PayslipDoc } from "./types";

// ---------- Admin ----------

export function usePayrollReport(month: string) {
  return useQuery({
    queryKey: ["payroll", "report", month],
    queryFn: () => api<PayrollReport>(`/payroll?month=${month}`),
    placeholderData: keepPreviousData,
  });
}

export function usePayrollRow(month: string, userId: string) {
  return useQuery({
    queryKey: ["payroll", "row", month, userId],
    queryFn: () => api<PayrollDetail>(`/payroll/${month}/${userId}`),
  });
}

// Paying or undoing changes the report, the person's advance balance and what they see on their own Salary tab.
function useRefreshAfterPay() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["payroll"] }),
      qc.invalidateQueries({ queryKey: ["ledger"] }),
      qc.invalidateQueries({ queryKey: ["staff", "detail"] }),
      qc.invalidateQueries({ queryKey: ["me"] }),
    ]);
}

export function usePayMonth(month: string, userId: string) {
  const done = useRefreshAfterPay();
  return useMutation({
    mutationFn: (v: { advanceDeductedPaise: number; acknowledgeUnmarked: boolean; includeExpenses: boolean }) =>
      api<{ row: PayrollRow }>(`/payroll/${month}/${userId}/pay`, { method: "POST", body: JSON.stringify(v) }),
    onSuccess: done,
  });
}

export function useUndoPayment(month: string, userId: string) {
  const done = useRefreshAfterPay();
  return useMutation({
    mutationFn: () => api<void>(`/payroll/${month}/${userId}`, { method: "DELETE" }),
    onSuccess: done,
  });
}

// ---------- Staff (own data) ----------

export function useMySalary() {
  return useQuery({ queryKey: ["me", "salary"], queryFn: () => api<MySalary>("/me/salary") });
}

export function fetchMyPayslip(month: string) {
  return api<PayslipDoc>(`/me/payslips/${month}`);
}
