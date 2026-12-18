import { useEffect } from "react";
import { AppState } from "react-native";
import { useMyToday } from "../../api/attendance";
import { sendPing } from "../../api/location";
import { getPingPosition } from "../../lib/location";

const PING_EVERY_MS = 10 * 60_000;

// Sends the phone's position to the admin while the person is at work (marked present today, and not yet
// checked out) and the app is open on screen. Company policy, so there is no switch for it (the staff app shows a notice saying this happens).
// It never runs in the background and never shows a permission prompt. The server enforces the at-work rule too.
export function useWorkLocation() {
  const today = useMyToday();
  const record = today.data?.record;
  const active = record?.status === "PRESENT" && !record.checkOutAt;

  useEffect(() => {
    if (!active) return;
    let stopped = false;

    const send = async () => {
      if (AppState.currentState !== "active") return;
      const fix = await getPingPosition();
      if (!fix || stopped) return;
      try {
        await sendPing({ lat: fix.lat, lng: fix.lng, accuracyM: fix.accuracyM });
      } catch {
        // A missed ping is not worth bothering anyone about; the next one will go through.
      }
    };

    void send();
    const timer = setInterval(() => void send(), PING_EVERY_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void send();
    });
    return () => {
      stopped = true;
      clearInterval(timer);
      sub.remove();
    };
  }, [active]);
}
