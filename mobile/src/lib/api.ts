import { expoClient } from "@better-auth/expo/client";
import { QueryClient } from "@tanstack/react-query";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const web = Platform.OS === "web";
export const API = web ? "" : (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
/** نسخة المتصفح للتطوير فقط: المستخدمون لهم الموقع نفسه */
export const authClient = createAuthClient({
  baseURL: web ? globalThis.location?.origin : API,
  plugins: [expoClient({ scheme: "mtaah", storagePrefix: "mtaah", storage: SecureStore })],
});

export const abs = (url: string) => (url.startsWith("/") ? API + url : url);
export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: (n, e) => n < 2 && !(e instanceof ApiFail && e.status >= 400) } } });

export class ApiFail extends Error {
  constructor(message: string, public status: number, public field?: string) { super(message); }
}

export async function api<T = { ok: true }>(path: string, method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET", body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (!web) {
    const cookie = await authClient.getCookie();
    if (cookie) headers.Cookie = cookie;
  }
  let res: Response;
  try {
    res = await fetch(`${API}/api/v1${path}`, { method, headers, credentials: web ? "same-origin" : "omit", body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiFail("تعذر الاتصال. تحقق من الإنترنت ثم حاول مرة أخرى.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFail(data?.error?.message ?? "حدث خطأ غير متوقع. حاول مرة أخرى.", res.status, data?.error?.field);
  return data as T;
}

export const query = (params: Record<string, string | undefined>) => {
  const q = Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
  return q ? `?${q}` : "";
};
