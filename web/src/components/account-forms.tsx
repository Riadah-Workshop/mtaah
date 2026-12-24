"use client";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, useAction } from "@/lib/client";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { FieldError } from "./ui";

export function DeleteSearch({ id }: { id: string }) {
  const router = useRouter();
  const { busy, run } = useAction();
  return <button type="button" disabled={busy} aria-label="حذف التنبيه" onClick={() => run(() => api(`/me/searches/${id}`, "DELETE"), () => { toast("حُذف التنبيه"); router.refresh(); })} className="grid size-11 place-items-center rounded-full text-bad hover:bg-bad-soft"><Trash2 className="size-5" /></button>;
}

/** تُعلَّم مقروءة بعد أن تظهر، ويبقى تمييز الجديد في هذه الزيارة */
export function MarkRead() {
  useEffect(() => { api("/me/notifications", "POST").catch(() => {}); }, []);
  return null;
}

export function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const err = (f: string) => (error?.field === f ? error.message : undefined);
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); void run(() => api("/me", "PATCH", body), () => { toast("حُفظت بياناتك"); router.refresh(); }); }}
      noValidate className="card space-y-4 p-5"
    >
      <label className="block font-semibold">الاسم الظاهر للناس<input name="name" defaultValue={name} maxLength={50} autoComplete="name" aria-invalid={Boolean(err("name"))} className="input mt-1 font-normal" /><FieldError>{err("name")}</FieldError></label>
      <label className="block font-semibold">رقم الجوال<input name="phone" type="tel" dir="ltr" defaultValue={phone} autoComplete="tel" aria-invalid={Boolean(err("phone"))} className="input mt-1 font-normal" /><span className="text-sm font-normal text-muted">يُملأ تلقائيًا في إعلاناتك الجديدة، ولا يظهر في صفحتك.</span><FieldError>{err("phone")}</FieldError></label>
      {error && !error.field && <FieldError>{error.message}</FieldError>}
      <button disabled={busy} className="btn btn-fill">حفظ</button>
    </form>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <section className="card p-5">
      <h2 className="text-lg">حذف الحساب</h2>
      <p className="mt-1 mb-4 text-muted">يُحذف حسابك وإعلاناتك وصورك ورسائلك فورًا، ولا يمكن استعادتها.</p>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-bad">حذف الحساب نهائيًا</button>
      <Sheet open={open} onClose={() => setOpen(false)} title="حذف حسابك نهائيًا؟">
        <p>لن تستطيع استعادة أي شيء بعد الحذف. هل أنت متأكد؟</p>
        {error && <FieldError>{error.message}</FieldError>}
        <div className="mt-5 flex gap-2">
          <button type="button" disabled={busy} onClick={() => run(() => api("/me", "DELETE"), () => window.location.assign("/"))} className="btn btn-bad flex-1">نعم، احذف حسابي</button>
          <button type="button" onClick={() => setOpen(false)} className="btn btn-line flex-1">تراجع</button>
        </div>
      </Sheet>
    </section>
  );
}
