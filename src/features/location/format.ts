import { formatTime } from "../../lib/date";

// "just now", "12 min ago", "3 h ago", or the clock time for anything older than a day.
export function ago(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatTime(iso);
}

// Link that opens the place in the phone's maps app (or Google Maps in a browser).
export function mapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
