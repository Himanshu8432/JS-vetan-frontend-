import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { StaffDetail, StaffInput, StaffList, StaffMember, StaffSensitive, StaffStatusFilter, Team } from "./types";

export function useStaffList(search: string, status: StaffStatusFilter) {
  return useQuery({
    queryKey: ["staff", "list", search, status],
    queryFn: () => api<StaffList>(`/staff?status=${status}&search=${encodeURIComponent(search)}`),
    placeholderData: keepPreviousData, // keep the old list on screen while typing, so it does not flicker
  });
}

export function useStaffMember(id: string) {
  return useQuery({ queryKey: ["staff", "detail", id], queryFn: () => api<StaffDetail>(`/staff/${id}`) });
}

// The full Aadhaar, PAN and bank numbers. Fetched only while the admin has tapped "Show", and dropped from memory as soon as they hide it.
export function useStaffSensitive(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ["staff", "sensitive", id],
    queryFn: () => api<StaffSensitive>(`/staff/${id}/sensitive`),
    enabled,
    gcTime: 0,
    staleTime: 0,
  });
}

export function useTeams() {
  return useQuery({ queryKey: ["teams"], queryFn: () => api<Team[]>("/teams") });
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: StaffInput) =>
      api<{ staff: StaffMember; temporaryPassword: string }>("/staff", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff"] }),
  });
}

export function useUpdateStaff(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<StaffInput> & { status?: "ACTIVE" | "INACTIVE"; isSubAdmin?: boolean }) =>
      api<StaffMember>(`/staff/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
    onSuccess: () => {
      // Who is a sub admin (or active) decides which expense claims the admin sees.
      void qc.invalidateQueries({ queryKey: ["expenses"] });
      return qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

// Permanent. Everything of theirs (attendance, ledger, expenses, salary records) is deleted with them.
export function useDeleteStaff(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>(`/staff/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["staff", id] });
      return qc.invalidateQueries();
    },
  });
}

export function useResetPassword(id: string) {
  return useMutation({
    mutationFn: () => api<{ temporaryPassword: string }>(`/staff/${id}/reset-password`, { method: "POST" }),
  });
}

export function useCreateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api<Team>("/teams", { method: "POST", body: JSON.stringify({ name }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}
