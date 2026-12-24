"use client";
import { createAuthClient } from "better-auth/react";
import { useState } from "react";

export const authClient = createAuthClient();

export class ApiFail extends Error {
  constructor(message: string, public status: number, public field?: string) { super(message); }
}

export async function api<T = { ok: true }>(path: string, method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      headers: body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiFail("تعذر الاتصال. تحقق من الإنترنت ثم حاول مرة أخرى.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFail(data?.error?.message ?? "حدث خطأ غير متوقع. حاول مرة أخرى.", res.status, data?.error?.field);
  return data as T;
}

export const goLogin = () => { window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`; };

/** ينفّذ طلبًا ويتابع حالته؛ يحوّل الزائر إلى صفحة الدخول إذا لزم */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiFail | null>(null);
  async function run<T>(work: () => Promise<T>, done?: (v: T) => void) {
    setBusy(true);
    setError(null);
    try {
      const v = await work();
      done?.(v);
    } catch (e) {
      const fail = e instanceof ApiFail ? e : new ApiFail("حدث خطأ غير متوقع. حاول مرة أخرى.", 0);
      if (fail.status === 401) goLogin();
      else setError(fail);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run, setError };
}
