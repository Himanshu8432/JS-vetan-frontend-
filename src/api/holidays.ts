import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Holiday, HolidayList } from "./types";

// Everyone can read holidays. Leave `year` out for the current year.
export function useHolidays(year?: number) {
  return useQuery({ queryKey: ["holidays", year ?? "current"], queryFn: () => api<HolidayList>(`/holidays${year ? `?year=${year}` : ""}`) });
}

export function useAddHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { date: string; name: string }) => api<Holiday>("/holidays", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}

export function useDeleteHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/holidays/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}
