import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  AdminAdvanceItem,
  AdvanceRequest,
  LedgerEntry,
  LedgerEntryInput,
  LedgerSummary,
  MyLedger,
  PersonLedger,
} from "./types";

// Anything that changes money also changes the totals shown on the ledger, the profile and the staff's own salary screen.
function useRefreshMoney() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["ledger"] }),
      qc.invalidateQueries({ queryKey: ["advances"] }),
      qc.invalidateQueries({ queryKey: ["staff", "detail"] }),
      qc.invalidateQueries({ queryKey: ["me"] }),
    ]);
}

// ---------- Admin ----------

export function useLedgerSummary() {
  return useQuery({ queryKey: ["ledger", "summary"], queryFn: () => api<LedgerSummary>("/ledger") });
}

export function usePersonLedger(userId: string | undefined) {
  return useQuery({
    queryKey: ["ledger", "person", userId],
    queryFn: () => api<PersonLedger>(`/ledger/${userId}`),
    enabled: !!userId,
  });
}

export function useAddLedgerEntry() {
  const done = useRefreshMoney();
  return useMutation({
    mutationFn: (v: LedgerEntryInput) =>
      api<{ entry: LedgerEntry; advanceDuePaise: number }>("/ledger", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: done,
  });
}

export function useDeleteLedgerEntry() {
  const done = useRefreshMoney();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/ledger/${id}`, { method: "DELETE" }),
    onSuccess: done,
  });
}

export function useAdvanceRequests(status: "PENDING" | "ALL") {
  return useQuery({
    queryKey: ["advances", "admin", status],
    queryFn: () => api<{ pendingCount: number; items: AdminAdvanceItem[] }>(`/advances?status=${status}`),
  });
}

export function useDecideAdvance() {
  const done = useRefreshMoney();
  return useMutation({
    mutationFn: (v: { id: string; decision: "APPROVED" | "REJECTED" }) =>
      api<AdvanceRequest>(`/advances/${v.id}/decision`, { method: "POST", body: JSON.stringify({ decision: v.decision }) }),
    onSettled: done,
  });
}

// ---------- Staff (own data) ----------

export function useMyLedger() {
  return useQuery({ queryKey: ["me", "ledger"], queryFn: () => api<MyLedger>("/me/ledger") });
}

export function useMyAdvances() {
  return useQuery({ queryKey: ["me", "advances"], queryFn: () => api<AdvanceRequest[]>("/me/advances") });
}

export function useCreateAdvance() {
  const done = useRefreshMoney();
  return useMutation({
    mutationFn: (v: { amountPaise: number; reason: string | null }) =>
      api<AdvanceRequest>("/me/advances", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: done,
  });
}

export function useCancelAdvance() {
  const done = useRefreshMoney();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/me/advances/${id}`, { method: "DELETE" }),
    onSuccess: done,
  });
}
