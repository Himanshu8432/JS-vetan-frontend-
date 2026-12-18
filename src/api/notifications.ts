import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { NotificationList } from "./types";

const KEY = ["notifications"] as const;
const POLL_MS = 60_000;

// Just the badge number. Cheap, so it is refreshed every minute and whenever the app comes back to the front.
export function useUnreadCount() {
  return useQuery({
    queryKey: [...KEY, "unread"],
    queryFn: () => api<{ unreadCount: number }>("/notifications/unread-count"),
    refetchInterval: POLL_MS,
    select: (d) => d.unreadCount,
  });
}

export function useNotifications() {
  return useQuery({ queryKey: [...KEY, "list"], queryFn: () => api<NotificationList>("/notifications"), refetchInterval: POLL_MS });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { all: true } | { ids: string[] }) => api<{ marked: number }>("/notifications/read", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/notifications/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
