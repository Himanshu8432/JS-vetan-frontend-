import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { Dashboard } from "./types";

// One request for the whole admin Home screen. Refreshes every minute while it is open.
export function useDashboard() {
  return useQuery({ queryKey: ["dashboard"], queryFn: () => api<Dashboard>("/dashboard"), refetchInterval: 60_000 });
}
