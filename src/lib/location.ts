import * as Location from "expo-location";

export interface Position {
  lat: number;
  lng: number;
}

export interface Fix extends Position {
  accuracyM: number | null;
}

const toFix = (p: Location.LocationObject): Fix => ({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy ?? null });

const within = <T>(work: Promise<T>, ms: number) => Promise.race([work, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

// Where the phone is at the moment of checking in or out. Null if it cannot tell; the person then cannot punch.
// Indoors a new fix can be slow, so a very recent and reasonably precise one is accepted instead.
export async function getPunchPosition(timeoutMs = 10_000): Promise<Fix | null> {
  try {
    const fresh = await within(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), timeoutMs);
    if (fresh) return toFix(fresh);
    const last = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000, requiredAccuracy: 200 });
    return last ? toFix(last) : null;
  } catch {
    return null;
  }
}

// A readable name for a spot ("12 FC Road, Pune"). The phone looks it up; null when it cannot (offline, or in a browser).
export async function getPlaceName(at: Position, timeoutMs = 4_000): Promise<string | null> {
  try {
    const found = await within(Location.reverseGeocodeAsync({ latitude: at.lat, longitude: at.lng }), timeoutMs);
    const a = found?.[0];
    if (!a) return null;
    const text = a.formattedAddress ?? [a.name, a.street, a.district, a.city, a.postalCode].filter(Boolean).join(", ");
    return text.slice(0, 200) || null;
  } catch {
    return null;
  }
}

// Quietly reads the current position for a location ping. It never shows a permission prompt: if the person has not
// already allowed location, or the phone cannot get a fix in time, it returns null and the ping is simply skipped.
export async function getPingPosition(timeoutMs = 15_000): Promise<Fix | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== "granted") return null;
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!pos) return null;
    return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyM: pos.coords.accuracy ?? null };
  } catch {
    return null;
  }
}

// What the phone currently allows. "blocked" means Android will not show the prompt again, only its settings can change it.
export async function getLocationAccess(): Promise<"granted" | "ask" | "blocked"> {
  try {
    const p = await Location.getForegroundPermissionsAsync();
    if (p.status === "granted") return "granted";
    return p.canAskAgain ? "ask" : "blocked";
  } catch {
    return "ask";
  }
}

// Asks the phone for permission. True if allowed.
export async function requestLocationPermission(): Promise<boolean> {
  try {
    return (await Location.requestForegroundPermissionsAsync()).status === "granted";
  } catch {
    return false;
  }
}
