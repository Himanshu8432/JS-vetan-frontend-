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

// Today's check-in selfies (userId -> base64 JPEG) for the faces on the map. They do not change during the day,
// so they are fetched once and kept, instead of every minute like the positions.
export function useLocationPhotos() {
  return useQuery({
    queryKey: ["locations", "photos"],
    queryFn: () => api<{ today: string; photos: Record<string, string> }>("/locations/photos"),
    staleTime: 10 * 60_000,
    select: (d) => d.photos,
  });
}
