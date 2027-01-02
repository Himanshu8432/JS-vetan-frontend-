import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { Platform } from "react-native";
import { api } from "../../api/client";
import type { NotificationKind } from "../../api/types";
import { destinationFor } from "./destination";

// Alerts from the server (a request, a decision, a payment...) that show up on the phone even when the app is closed.
// They use their own channel and sound, so they never sound like the daily reminders (which ring like an alarm).
// Needs Google's Firebase set up for the app; without it the phone cannot get a token and this quietly does nothing.

// Off until Firebase is set up for the app: set "extra.pushEnabled" to true in app.json together with android.googleServicesFile.
// While it is off the app never asks for a push token, so nothing extra happens on the phone.
export const PUSH_SUPPORTED = Platform.OS === "android" && (Constants.expoConfig?.extra as { pushEnabled?: boolean } | undefined)?.pushEnabled === true;
// A new channel id per sound: Android keeps a channel's sound for good once it exists.
const CHANNEL_ID = "alerts";
const TOKEN_KEY = "vetan.pushToken";

async function ensureChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "App alerts",
    description: "Requests, approvals, payments and other updates from the app.",
    // eslint-disable-next-line import/namespace -- the linter cannot follow the package's re-export
    importance: Notifications.AndroidImportance.HIGH,
    sound: "notify.wav",
    enableVibrate: true,
    vibrationPattern: [0, 250, 150, 250],
    // eslint-disable-next-line import/namespace -- same reason
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

// Asks for permission, gets this phone's push token and tells the server. Safe to call on every sign-in and app start.
export async function registerForPush(): Promise<void> {
  if (!PUSH_SUPPORTED) return;
  try {
    await ensureChannel();
    let status = await Notifications.getPermissionsAsync();
    if (!status.granted && status.canAskAgain) status = await Notifications.requestPermissionsAsync();
    if (!status.granted) return;
    const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await api<void>("/me/devices", { method: "POST", body: JSON.stringify({ token }) });
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    // No Firebase set up, no network, or notifications blocked: the in-app list still works.
  }
}

// On sign-out, while the session is still valid: this phone stops getting that person's alerts.
export async function unregisterPush(): Promise<void> {
  if (!PUSH_SUPPORTED) return;
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return;
    await api<void>("/me/devices/remove", { method: "POST", body: JSON.stringify({ token }) });
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    /* the server forgets a dead token by itself */
  }
}

// Tapping an alert opens the screen it is about. Reminders carry no kind, so they are left alone.
let lastOpened = "";
export function openFromNotification(response: Notifications.NotificationResponse | null, role: "ADMIN" | "STAFF" | undefined): void {
  if (!response || response.notification.request.identifier === lastOpened) return; // each alert opens once
  lastOpened = response.notification.request.identifier;
  const kind = response.notification.request.content.data?.kind as NotificationKind | undefined;
  if (!kind) return;
  const dest = destinationFor(kind, role);
  if (dest) router.push(dest);
}
