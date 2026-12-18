import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

// A phone build must talk to the real server over https. A build still pointing at localhost, plain http or the
// placeholder address would otherwise just say "can't reach the server", which sends people hunting for a network problem.
const MISCONFIGURED = !__DEV__ && Platform.OS !== "web" && (!/^https:\/\//.test(BASE_URL) || /localhost|example\.com|YOUR-DOMAIN/i.test(BASE_URL));

const ACCESS_KEY = "vetan.accessToken";
const REFRESH_KEY = "vetan.refreshToken";

export interface ApiUser {
  id: string;
  name: string;
  mobile: string;
  role: "ADMIN" | "STAFF";
  status: "ACTIVE" | "INACTIVE";
  employeeCode: string | null;
  designation: string | null;
  team: string | null;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// SecureStore has no web version. On web (used only for development previews) fall back to localStorage.
const storage = {
  get: (k: string) => (Platform.OS === "web" ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k)),
  set: async (k: string, v: string) => {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(k, v);
    else await SecureStore.setItemAsync(k, v);
  },
  del: async (k: string) => {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(k);
    else await SecureStore.deleteItemAsync(k);
  },
};

export const tokenStore = {
  async get() {
    const [accessToken, refreshToken] = await Promise.all([
      storage.get(ACCESS_KEY),
      storage.get(REFRESH_KEY),
    ]);
    return { accessToken, refreshToken };
  },
  async set(accessToken: string, refreshToken: string) {
    await Promise.all([
      storage.set(ACCESS_KEY, accessToken),
      storage.set(REFRESH_KEY, refreshToken),
    ]);
  },
  async clear() {
    await Promise.all([storage.del(ACCESS_KEY), storage.del(REFRESH_KEY)]);
  },
};

// Called when a refresh fails, so the auth store can sign the user out.
let onSessionExpired: () => void = () => undefined;
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn;
};

async function rawRequest(path: string, init: RequestInit, accessToken?: string | null) {
  if (MISCONFIGURED) throw new ApiError(0, "This version of the app has no server address set. Ask whoever built it for a new APK.");
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        // Only declare JSON when there is a body. The server rejects "JSON" with an empty body (DELETE, bodiless POST).
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your internet connection.");
  }
  return res;
}

// One refresh at a time, even if several requests hit a 401 together.
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    const { refreshToken } = await tokenStore.get();
    if (!refreshToken) return null;
    const res = await rawRequest("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) });
    if (!res.ok) return null;
    const data = (await res.json()) as { accessToken: string; refreshToken: string };
    await tokenStore.set(data.accessToken, data.refreshToken);
    return data.accessToken;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { accessToken } = await tokenStore.get();
  let res = await rawRequest(path, init, accessToken);

  if (res.status === 401 && accessToken) {
    const fresh = await refreshAccessToken();
    if (!fresh) {
      await tokenStore.clear();
      onSessionExpired();
      throw new ApiError(401, "Your session has expired. Please sign in again.");
    }
    res = await rawRequest(path, init, fresh);
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(res.status, body?.message ?? "Something went wrong. Please try again.");
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export async function login(mobile: string, password: string, role: "ADMIN" | "STAFF") {
  const res = await rawRequest("/auth/login", { method: "POST", body: JSON.stringify({ mobile, password, role }) });
  const body = (await res.json().catch(() => null)) as
    | { accessToken: string; refreshToken: string; user: ApiUser; message?: string }
    | null;
  if (!res.ok || !body) throw new ApiError(res.status, body?.message ?? "Could not sign in. Please try again.");
  await tokenStore.set(body.accessToken, body.refreshToken);
  return body.user;
}

export async function logoutRequest() {
  const { refreshToken } = await tokenStore.get();
  if (refreshToken) {
    await rawRequest("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }).catch(() => undefined);
  }
  await tokenStore.clear();
}
