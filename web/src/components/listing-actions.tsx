"use client";
import { Flag, MessageCircle, Phone, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LIMITS, REPORT_REASONS } from "@shared/catalog";
import { api, useAction } from "@/lib/client";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { FieldError } from "./ui";

export function ViewTracker({ id }: { id: number }) {
  useEffect(() => { api(`/listings/${id}/view`, "POST").catch(() => {}); }, [id]);
  return null;
}

export function ShareButton({ title }: { title: string }) {
  async function share() {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) await navigator.share({ title: `${title} | متاح`, url });
      else { await navigator.clipboard.writeText(url); toast("نُسخ رابط الإعلان"); }
    } catch { /* أغلق المستخدم نافذة المشاركة */ }
  }
  return <button type="button" onClick={share} className="btn btn-line"><Share2 className="size-5" aria-hidden />مشاركة</button>;
}

const QUICK = ["مرحبًا، هل ما زال متاحًا؟", "ما آخر سعر؟", "أين يمكنني معاينته؟", "هل تقبل المبادلة؟"];

export function ContactSeller({ id, title, hasPhone }: { id: number; title: string; hasPhone: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState(QUICK[0]);
  const [contact, setContact] = useState<{ phone: string; whatsapp: boolean } | null>(null);
  const send = useAction();
  const reveal = useAction();
  const wa = contact && `https://wa.me/${contact.phone.replace(/^00/, "").replace(/^0/, "963")}?text=${encodeURIComponent(`مرحبًا، رأيت إعلانك «${title}» في متاح. هل ما زال متاحًا؟`)}`;
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => setOpen(true)} className="btn btn-fill flex-1"><MessageCircle className="size-5" aria-hidden />راسل البائع</button>
      {hasPhone && !contact && (
        <button type="button" disabled={reveal.busy} onClick={() => reveal.run(() => api<{ phone: string; whatsapp: boolean }>(`/listings/${id}/phone`, "POST"), setContact)} className="btn btn-soft flex-1"><Phone className="size-5" aria-hidden />أظهر الرقم</button>
      )}
      {contact && <a href={`tel:${contact.phone}`} dir="ltr" className="btn btn-soft flex-1"><Phone className="size-5" aria-hidden />{contact.phone}</a>}
      {contact?.whatsapp && <a href={wa!} target="_blank" rel="noopener noreferrer" className="btn btn-line w-full">واتساب</a>}
      {reveal.error && <FieldError>{reveal.error.message}</FieldError>}
      <Sheet open={open} onClose={() => setOpen(false)} title="راسل البائع">
        <form onSubmit={(e) => { e.preventDefault(); void send.run(() => api<{ id: string }>(`/listings/${id}/message`, "POST", { body }), (r) => router.push(`/messages/${r.id}`)); }}>
          <div className="mb-3 flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} type="button" aria-pressed={q === body} onClick={() => setBody(q)} className="chip text-sm">{q}</button>)}</div>
          <label><span className="sr-only">الرسالة</span><textarea rows={4} maxLength={LIMITS.message} value={body} onChange={(e) => setBody(e.target.value)} className="input" /></label>
          {send.error && <FieldError>{send.error.message}</FieldError>}
          <button disabled={send.busy} className="btn btn-fill mt-3 w-full">{send.busy ? "جارٍ الإرسال…" : "إرسال"}</button>
          <p className="mt-3 text-sm text-muted">عاين السلعة قبل الدفع، ولا ترسل عربونًا لمن لا تعرفه.</p>
        </form>
      </Sheet>
    </div>
  );
}

export function ReportButton({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useAction();
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    void run(() => api(`/listings/${id}/report`, "POST", body), () => { setOpen(false); toast("وصلنا بلاغك، وسنراجع الإعلان. شكرًا لك."); });
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-line"><Flag className="size-5" aria-hidden />إبلاغ</button>
      <Sheet open={open} onClose={() => setOpen(false)} title="ما المشكلة في هذا الإعلان؟">
        <form onSubmit={submit}>
          <div className="space-y-1">
            {Object.entries(REPORT_REASONS).map(([k, label]) => <label key={k} className="flex min-h-11 items-center gap-3 rounded-xl px-2 hover:bg-soft"><input type="radio" name="reason" value={k} className="size-5 accent-[var(--fill)]" />{label}</label>)}
          </div>
          <label className="mt-3 block font-semibold">تفاصيل (اختياري)<textarea name="details" rows={3} maxLength={1000} className="input mt-1 font-normal" /></label>
          {error && <FieldError>{error.message}</FieldError>}
          <button disabled={busy} className="btn btn-fill mt-4 w-full">إرسال البلاغ</button>
        </form>
      </Sheet>
    </>
  );
}
