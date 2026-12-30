import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// A daily alert the person sets for themselves, for example "time to check out" at 6:30 PM. It is a notification the
// phone schedules by itself, so it needs no internet and no server, and it still rings when the app is closed.

export interface Reminder {
  id: string;
  hour: number; // 0-23
  minute: number; // 0-59
  label: string;
  enabled: boolean;
}

export const REMINDERS_SUPPORTED = Platform.OS !== "web";
export const DEFAULT_LABEL = "Time to check out";
const CHANNEL_ID = "reminders";
const keyFor = (userId: string) => `vetan.reminders.${userId}`;

export function formatClock(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

// "HH:MM" (24 hour) from a time field.
export const toClock = (hour: number, minute: number) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

export function parseClock(text: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}

export function sortReminders(list: Reminder[]): Reminder[] {
  return [...list].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
}

export async function loadReminders(userId: string): Promise<Reminder[]> {
  if (!REMINDERS_SUPPORTED) return [];
  try {
    const raw = await SecureStore.getItemAsync(keyFor(userId));
    const list = raw ? (JSON.parse(raw) as Reminder[]) : [];
    return Array.isArray(list) ? sortReminders(list) : [];
  } catch {
    return [];
  }
}

export async function saveReminders(userId: string, list: Reminder[]): Promise<void> {
  await SecureStore.setItemAsync(keyFor(userId), JSON.stringify(list));
}

let handlerSet = false;
// Shows the alert even when the app is open on screen.
export function initReminders(): void {
  if (!REMINDERS_SUPPORTED || handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Reminders",
    // eslint-disable-next-line import/namespace -- the linter cannot follow the package's re-export
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

// Asks the phone for permission to show notifications. True when it is allowed.
export async function askPermission(): Promise<boolean> {
  if (!REMINDERS_SUPPORTED) return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Makes the phone's schedule match the list: only reminders that are switched on, each one every day.
export async function applyReminders(list: Reminder[]): Promise<void> {
  if (!REMINDERS_SUPPORTED) return;
  await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of list.filter((x) => x.enabled)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Vetan", body: r.label, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId: CHANNEL_ID },
    });
  }
}

// On sign-out: nothing of this person should keep ringing on the phone.
export async function clearScheduledReminders(): Promise<void> {
  if (!REMINDERS_SUPPORTED) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    /* nothing scheduled */
  }
}
