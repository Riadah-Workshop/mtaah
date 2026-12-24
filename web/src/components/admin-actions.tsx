"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useAction } from "@/lib/client";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { FieldError } from "./ui";

/** زر إجراء إداري، يطلب سببًا أو تأكيدًا متى حُدّد `ask` */
export function AdminAction({ path, method = "POST", body, label, done, kind = "btn-line", ask }: {
  path: string; method?: "POST" | "DELETE"; body?: Record<string, unknown>; label: string; done: string; kind?: "btn-line" | "btn-bad" | "btn-soft";
  ask?: { title: string; text?: string; field?: "note" | "reason"; placeholder?: string };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const { busy, error, run } = useAction();
  const go = () => run(() => api(`/admin/${path}`, method, ask?.field ? { ...body, [ask.field]: text } : body), () => { setOpen(false); toast(done); router.refresh(); });
  return (
    <>
      <button type="button" disabled={busy} onClick={() => (ask ? setOpen(true) : go())} className={`btn ${kind} px-3 text-sm`}>{label}</button>
      {!open && error && <FieldError>{error.message}</FieldError>}
      {ask && (
        <Sheet open={open} onClose={() => setOpen(false)} title={ask.title}>
          <form onSubmit={(e) => { e.preventDefault(); void go(); }}>
            {ask.text && <p className="mb-3">{ask.text}</p>}
            {ask.field && <label><span className="sr-only">السبب</span><textarea rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={ask.placeholder} className="input" /></label>}
            {error && <FieldError>{error.message}</FieldError>}
            <button disabled={busy} className="btn btn-fill mt-4 w-full">{label}</button>
          </form>
        </Sheet>
      )}
    </>
  );
}

export function CategoryRow({ id, name, active, listings, root }: { id: string; name: string; active: boolean; listings: number; root: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const { busy, error, run } = useAction();
  const save = (body: { nameAr: string; active: boolean }) => run(() => api(`/admin/categories/${id}`, "POST", body), () => { toast("حُفظ القسم"); router.refresh(); });
  return (
    <form onSubmit={(e) => { e.preventDefault(); void save({ nameAr: value, active }); }} className={`flex flex-wrap items-center gap-2 border-b py-2 last:border-0 ${root ? "" : "ps-6"}`}>
      <input aria-label="اسم القسم" value={value} maxLength={40} onChange={(e) => setValue(e.target.value)} className={`input w-52 flex-1 ${root ? "font-semibold" : ""} ${active ? "" : "line-through opacity-70"}`} />
      <span className="w-24 text-sm text-muted">{listings} إعلان</span>
      {value !== name && <button disabled={busy} className="btn btn-fill px-3 text-sm">حفظ</button>}
      <button type="button" disabled={busy} onClick={() => save({ nameAr: name, active: !active })} className="btn btn-line px-3 text-sm">{active ? "إخفاء" : "إظهار"}</button>
      {error && <FieldError>{error.message}</FieldError>}
    </form>
  );
}

export function AddCategory({ parentId }: { parentId: string }) {
  const router = useRouter();
  const [nameAr, setName] = useState("");
  const { busy, error, run } = useAction();
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(() => api("/admin/categories", "POST", { parentId, nameAr }), () => { setName(""); toast("أُضيف القسم"); router.refresh(); }); }} className="mt-2 flex flex-wrap gap-2 ps-6">
      <input aria-label="قسم فرعي جديد" placeholder="قسم فرعي جديد" value={nameAr} maxLength={40} onChange={(e) => setName(e.target.value)} className="input w-52 flex-1" />
      <button disabled={busy} className="btn btn-soft px-3 text-sm">إضافة</button>
      {error && <FieldError>{error.message}</FieldError>}
    </form>
  );
}

export function BroadcastForm() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sure, setSure] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSure(true); }} className="card max-w-xl space-y-4 p-5">
      <label className="block font-semibold">العنوان<input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} className="input mt-1 font-normal" /></label>
      <label className="block font-semibold">النص<textarea rows={3} value={body} maxLength={200} onChange={(e) => setBody(e.target.value)} className="input mt-1 font-normal" /></label>
      <button className="btn btn-fill">متابعة</button>
      <Sheet open={sure} onClose={() => setSure(false)} title="إرسال إلى كل الأعضاء؟">
        <p>سيصل هذا الإشعار إلى كل من لديه حساب، ولا يمكن سحبه.</p>
        <div className="my-4 rounded-2xl bg-soft p-4"><strong>{title || "بلا عنوان"}</strong><p>{body}</p></div>
        {error && <FieldError>{error.message}</FieldError>}
        <button type="button" disabled={busy} onClick={() => run(() => api<{ sent: number }>("/admin/broadcast", "POST", { title, body }), (r) => { setSure(false); setTitle(""); setBody(""); toast(`أُرسل إلى ${r.sent} من الأعضاء`); })} className="btn btn-fill w-full">{busy ? "جارٍ الإرسال…" : "أرسل الآن"}</button>
      </Sheet>
    </form>
  );
}
