import { create } from "zustand";
import { unregisterPush } from "../features/notifications/push";
import { clearScheduledReminders } from "../features/reminders/reminders";
import { ApiError, api, login, logoutRequest, setSessionExpiredHandler, tokenStore, type ApiUser } from "../api/client";

interface AuthState {
  user: ApiUser | null;
  ready: boolean; // false until we have checked for a saved session
  hydrate: () => Promise<void>;
  signIn: (mobile: string, password: string, role: "ADMIN" | "STAFF") => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,

  async hydrate() {
    const { accessToken } = await tokenStore.get();
    if (!accessToken) return set({ ready: true });
    try {
      const user = await api<ApiUser>("/auth/me");
      set({ user, ready: true });
    } catch (err) {
      // A real 401 already cleared the tokens. For a network error keep them so the next launch can retry.
      if (!(err instanceof ApiError) || err.status === 401) await tokenStore.clear();
      set({ user: null, ready: true });
    }
  },

  async signIn(mobile, password, role) {
    const user = await login(mobile, password, role);
    set({ user });
  },

  async signOut() {
    await unregisterPush(); // needs the session, so before logging out
    await logoutRequest();
    await clearScheduledReminders();
    set({ user: null });
  },
}));

setSessionExpiredHandler(() => useAuth.setState({ user: null }));
