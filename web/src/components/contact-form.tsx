"use client";
import { useState } from "react";
import { api, useAction } from "@/lib/client";
import { FieldError } from "./ui";

export function ContactForm({ name = "", email = "" }: { name?: string; email?: string }) {
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status" className="card p-6 text-lg font-semibold">وصلتنا رسالتك. سنرد عليك في أقرب وقت على بريدك.</p>;
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    void run(() => api("/contact", "POST", body), () => setSent(true));
  };
  const err = (f: string) => (error?.field === f ? error.message : undefined);
  return (
    <form onSubmit={submit} noValidate className="card space-y-4 p-5 md:p-7">
      <label className="block font-semibold">الاسم<input name="name" autoComplete="name" defaultValue={name} aria-invalid={Boolean(err("name"))} className="input mt-1 font-normal" /><FieldError>{err("name")}</FieldError></label>
      <label className="block font-semibold">البريد الإلكتروني<input name="email" type="email" dir="ltr" autoComplete="email" defaultValue={email} aria-invalid={Boolean(err("email"))} className="input mt-1 text-start font-normal" /><FieldError>{err("email")}</FieldError></label>
      <label className="block font-semibold">رسالتك<textarea name="body" rows={6} aria-invalid={Boolean(err("body"))} className="input mt-1 font-normal" /><FieldError>{err("body")}</FieldError></label>
      {error && !error.field && <FieldError>{error.message}</FieldError>}
      <button disabled={busy} className="btn btn-fill w-full">{busy ? "جارٍ الإرسال…" : "إرسال"}</button>
    </form>
  );
}
