import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { LocationOverview } from "./types";

// ---------- Staff ----------

export function sendPing(p: { lat: number; lng: number; accuracyM: number | null }) {
  return api<{ saved: boolean }>("/me/location/ping", { method: "POST", body: JSON.stringify(p) });
}

// ---------- Admin ----------

// Refreshes by itself every minute while the screen is open, so the map stays current without pulling down.
export function useLocationOverview() {
  return useQuery({
    queryKey: ["locations"],
    queryFn: () => api<LocationOverview>("/locations"),
    refetchInterval: 60_000,
  });
}
