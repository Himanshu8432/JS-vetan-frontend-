import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  AdminLeaveItem,
  AttendanceDay,
  AttendancePhotos,
  AttendanceRecord,
  AttendanceStatus,
  LeaveRequest,
  MyMonth,
  MyToday,
} from "./types";

// ---------- Admin ----------

export function useAttendanceDay(date: string | undefined) {
  return useQuery({
    queryKey: ["attendance", "day", date ?? "today"],
    queryFn: () => api<AttendanceDay>(`/attendance${date ? `?date=${date}` : ""}`),
    placeholderData: keepPreviousData,
  });
}

// Tapping P / H / A updates the screen straight away, then confirms with the server (and undoes it on failure).
export function useMarkAttendance(date: string | undefined) {
  const qc = useQueryClient();
  const key = ["attendance", "day", date ?? "today"];
  return useMutation({
    mutationFn: (v: { userId: string; date: string; status: Exclude<AttendanceStatus, "LEAVE"> }) =>
      api<AttendanceRecord>("/attendance", { method: "PUT", body: JSON.stringify(v) }),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<AttendanceDay>(key);
      if (previous) {
        const items = previous.items.map((i) => (i.userId === v.userId ? { ...i, status: v.status } : i));
        qc.setQueryData<AttendanceDay>(key, { ...previous, items, counts: recount(items, previous.counts) });
      }
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["attendance"] });
      void qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

function recount(items: AttendanceDay["items"], old: AttendanceDay["counts"]): AttendanceDay["counts"] {
  const n = (s: AttendanceStatus) => items.filter((i) => i.status === s).length;
  const present = n("PRESENT");
  return {
    ...old,
    present,
    absent: n("ABSENT"),
    leave: n("LEAVE"),
    notMarked: items.filter((i) => i.status === null).length,
  };
}

export function useMarkAllPresent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (date: string) => api<{ marked: number }>("/attendance/mark-all-present", { method: "POST", body: JSON.stringify({ date }) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["attendance"] });
      void qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

export function useAttendancePhotos(userId: string, date: string) {
  return useQuery({
    queryKey: ["attendance", "photos", userId, date],
    queryFn: () => api<AttendancePhotos>(`/attendance/photos?userId=${encodeURIComponent(userId)}&date=${date}`),
  });
}

export function useLeaveRequests(status: "PENDING" | "ALL") {
  return useQuery({
    queryKey: ["leave", "admin", status],
    queryFn: () => api<{ pendingCount: number; items: AdminLeaveItem[] }>(`/leave?status=${status}`),
  });
}

export function useDecideLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: "APPROVED" | "REJECTED" }) =>
      api<LeaveRequest>(`/leave/${v.id}/decision`, { method: "POST", body: JSON.stringify({ decision: v.decision }) }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["leave"] });
      void qc.invalidateQueries({ queryKey: ["attendance"] });
      void qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

// ---------- Staff (own data) ----------

export function useMyToday() {
  return useQuery({ queryKey: ["me", "today"], queryFn: () => api<MyToday>("/me/attendance/today") });
}

export function useMyMonth(month: string | undefined) {
  return useQuery({
    queryKey: ["me", "month", month ?? "current"],
    queryFn: () => api<MyMonth>(`/me/attendance${month ? `?month=${month}` : ""}`),
    placeholderData: keepPreviousData,
  });
}

function useInvalidateMine() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["me"] });
}

export interface PunchInput {
  photo: string; // base64 JPEG
  lat: number;
  lng: number;
  accuracyM: number | null;
  place: string | null;
}

export function usePunch(kind: "check-in" | "check-out") {
  const done = useInvalidateMine();
  return useMutation({
    mutationFn: (v: PunchInput) => api<AttendanceRecord>(`/me/attendance/${kind}`, { method: "POST", body: JSON.stringify(v) }),
    onSuccess: done,
  });
}

export function useMyLeave() {
  return useQuery({ queryKey: ["me", "leave"], queryFn: () => api<LeaveRequest[]>("/me/leave") });
}

export function useCreateLeave() {
  const done = useInvalidateMine();
  return useMutation({
    mutationFn: (v: { fromDate: string; toDate: string; reason: string | null }) =>
      api<LeaveRequest>("/me/leave", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: done,
  });
}

export function useCancelLeave() {
  const done = useInvalidateMine();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/me/leave/${id}`, { method: "DELETE" }),
    onSuccess: done,
  });
}
