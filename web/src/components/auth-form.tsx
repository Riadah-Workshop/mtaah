"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/client";
import { ProviderIcon } from "./icons";
import { FieldError } from "./ui";

type Provider = "google" | "facebook" | "apple";
type Mode = "login" | "signup" | "forgot";
const NAMES: Record<Provider, string> = { google: "Google", facebook: "Facebook", apple: "Apple" };

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "البريد أو كلمة المرور غير صحيحة.",
  USER_ALREADY_EXISTS: "هذا البريد مسجل من قبل. جرّب الدخول بدل إنشاء حساب.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "هذا البريد مسجل من قبل. جرّب الدخول بدل إنشاء حساب.",
  PASSWORD_TOO_SHORT: "كلمة المرور قصيرة. استخدم 8 أحرف على الأقل.",
  PASSWORD_TOO_LONG: "كلمة المرور طويلة جدًا.",
  INVALID_EMAIL: "البريد الإلكتروني غير صحيح.",
  EMAIL_NOT_VERIFIED: "لم تفعّل حسابك بعد. أرسلنا رابط التفعيل إلى بريدك.",
  BANNED_USER: "هذا الحساب موقوف. تواصل مع إدارة متاح للاستفسار.",
  INVALID_TOKEN: "انتهت صلاحية الرابط. اطلب رابطًا جديدًا.",
};
export const authMessage = (e: { code?: string; status?: number }) =>
  MESSAGES[e.code ?? ""] ?? (e.status === 429 ? "محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى." : "تعذر إتمام الطلب. تحقق من الإنترنت ثم حاول مرة أخرى.");

export function AuthForm({ next, providers, mailer, failed }: { next: string; providers: Provider[]; mailer: boolean; failed: boolean }) {
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(failed ? "لم يكتمل الدخول. حاول مرة أخرى أو استخدم طريقة أخرى." : "");
  const [sent, setSent] = useState("");
  const change = (m: Mode) => { setMode(m); setError(""); };

  async function attempt(work: () => Promise<{ error: { code?: string; status?: number } | null }>, done?: () => void) {
    setBusy(true);
    setError("");
    try {
      const r = await work();
      if (r.error) setError(authMessage(r.error));
      else done?.();
    } catch {
      setError(authMessage({}));
    }
    setBusy(false);
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const [email, password, name] = ["email", "password", "name"].map((k) => String(f.get(k) ?? "").trim());
    // تحميل كامل حتى يعيد الخادم رسم الترويسة باسم المستخدم
    const enter = () => window.location.assign(next);
    if (mode === "forgot") return void attempt(() => authClient.requestPasswordReset({ email, redirectTo: "/reset-password" }), () => setSent(`إن كان ${email} مسجلًا لدينا فستصلك رسالة فيها رابط لاختيار كلمة مرور جديدة.`));
    if (mode === "login") return void attempt(() => authClient.signIn.email({ email, password: String(f.get("password")) }), enter);
    if (name.length < 2) return setError("اكتب اسمك من حرفين على الأقل.");
    if (password.length < 8) return setError(MESSAGES.PASSWORD_TOO_SHORT);
    void attempt(() => authClient.signUp.email({ name: name.slice(0, 50), email, password: String(f.get("password")), callbackURL: next }), () => (mailer ? setSent(`أرسلنا رابط التفعيل إلى ${email}. افتحه لتبدأ استخدام متاح.`) : enter()));
  }

  if (sent) return <div className="card p-7 text-center"><h1 className="text-2xl">تحقق من بريدك</h1><p role="status" className="mt-2">{sent}</p><p className="mt-2 text-sm text-muted">لم تصلك الرسالة؟ ابحث عنها في البريد غير المرغوب.</p></div>;
  return (
    <div className="card p-5 md:p-8">
      <h1 className="text-center text-2xl">{{ login: "أهلًا بك في متاح", signup: "حساب جديد في متاح", forgot: "نسيت كلمة المرور؟" }[mode]}</h1>
      <p className="mt-1 mb-6 text-center text-muted">{mode === "forgot" ? "اكتب بريدك وسنرسل لك رابطًا لاختيار كلمة جديدة." : "حساب واحد للنشر والمراسلة والمفضلة، مجانًا."}</p>
      {mode !== "forgot" && providers.length > 0 && (
        <>
          <div className="space-y-2">
            {providers.map((p) => <button key={p} type="button" disabled={busy} className="btn btn-line w-full" onClick={() => attempt(() => authClient.signIn.social({ provider: p, callbackURL: next, errorCallbackURL: "/login?error=1" }))}><ProviderIcon name={p} />المتابعة عبر {NAMES[p]}</button>)}
          </div>
          <p className="my-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">أو بالبريد الإلكتروني</p>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && <label className="block font-semibold">الاسم<input name="name" required maxLength={50} autoComplete="name" className="input mt-1 font-normal" /></label>}
        <label className="block font-semibold">البريد الإلكتروني<input name="email" type="email" required dir="ltr" autoComplete="email" className="input mt-1 font-normal" /></label>
        {mode !== "forgot" && <label className="block font-semibold">كلمة المرور<input name="password" type="password" required dir="ltr" autoComplete={mode === "login" ? "current-password" : "new-password"} className="input mt-1 font-normal" />{mode === "signup" && <span className="mt-1 block text-sm font-normal text-muted">8 أحرف على الأقل</span>}</label>}
        {error && <FieldError>{error}</FieldError>}
        <button disabled={busy} className="btn btn-fill w-full">{busy ? "لحظة…" : { login: "دخول", signup: "إنشاء الحساب", forgot: "أرسل الرابط" }[mode]}</button>
      </form>
      {mode === "login" && mailer && <button type="button" onClick={() => change("forgot")} className="link mt-3 min-h-11">نسيت كلمة المرور؟</button>}
      <p className="mt-4 border-t pt-4 text-center">
        {mode === "login" ? "ليس لديك حساب؟ " : "لديك حساب؟ "}
        <button type="button" onClick={() => change(mode === "login" ? "signup" : "login")} className="link min-h-11 px-1">{mode === "login" ? "أنشئ حسابًا" : "ادخل إليه"}</button>
      </p>
      {mode !== "forgot" && <p className="text-center text-sm text-muted">بالمتابعة فأنت توافق على <Link href="/terms" className="link">الشروط</Link> و<Link href="/privacy" className="link">سياسة الخصوصية</Link>.</p>}
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  if (done) return <div className="card p-7 text-center"><h1 className="text-2xl">تغيّرت كلمة المرور</h1><Link href="/login" className="btn btn-fill mt-5">ادخل بكلمتك الجديدة</Link></div>;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const newPassword = String(new FormData(e.currentTarget).get("password"));
    if (newPassword.length < 8) return setError(MESSAGES.PASSWORD_TOO_SHORT);
    setBusy(true);
    const r = await authClient.resetPassword({ newPassword, token }).catch(() => ({ error: {} }));
    setBusy(false);
    if (r.error) setError(authMessage(r.error));
    else setDone(true);
  }
  return (
    <form onSubmit={submit} className="card space-y-4 p-7">
      <h1 className="text-2xl">كلمة مرور جديدة</h1>
      <label className="block font-semibold">كلمة المرور<input name="password" type="password" dir="ltr" required autoComplete="new-password" className="input mt-1 font-normal" /><span className="text-sm font-normal text-muted">8 أحرف على الأقل</span></label>
      {error && <FieldError>{error}</FieldError>}
      <button disabled={busy} className="btn btn-fill w-full">حفظ</button>
    </form>
  );
}
