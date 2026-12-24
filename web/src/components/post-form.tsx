"use client";
import { ChevronRight, ImagePlus, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CONDITIONS, CURRENCIES, LIMITS, PRICE_TYPES, type Condition, type Currency, type PriceType } from "@shared/catalog";
import type { Category, Photo } from "@shared/types";
import { api, useAction } from "@/lib/client";
import { shrink } from "@/lib/shrink";
import { CategoryIcon } from "./icons";
import { PlacePicker, type PickedPlace } from "./place-picker";
import { toast } from "./toast";
import { FieldError } from "./ui";

export type PostValues = {
  title: string; description: string; categoryId: string; place: PickedPlace | null; priceType: PriceType; price: string; currency: Currency;
  condition: Condition | ""; attributes: Record<string, string>; phone: string; whatsapp: boolean; photos: Photo[];
};
const DRAFT = "mtaah-draft";
type Props = { categories: Category[]; editId?: number; saved?: PostValues; profilePhone: string };

/** تُستعاد المسودة من الجهاز، فلا يضيع ما كُتب إذا انقطع الاتصال */
export function PostForm(props: Props) {
  const stored = useSyncExternalStore(() => () => {}, () => localStorage.getItem(DRAFT) ?? "", () => null);
  const [discarded, setDiscarded] = useState(0);
  if (props.saved) return <Form {...props} initial={props.saved} />;
  if (stored === null) return <p className="py-20 text-center text-muted">لحظة…</p>;
  const blank: PostValues = { title: "", description: "", categoryId: "", place: null, priceType: "fixed", price: "", currency: "SYP", condition: "", attributes: {}, phone: props.profilePhone, whatsapp: true, photos: [] };
  let draft: Partial<PostValues> = {};
  try { draft = discarded ? {} : JSON.parse(stored || "{}"); } catch { /* مسودة تالفة */ }
  return <Form key={discarded} {...props} initial={{ ...blank, ...draft }} onDiscard={() => { localStorage.removeItem(DRAFT); setDiscarded((n) => n + 1); }} />;
}

function Form({ categories, editId, initial, onDiscard }: Props & { initial: PostValues; onDiscard?: () => void }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [restored] = useState(Boolean(onDiscard && (initial.title || initial.photos.length || initial.categoryId)));
  const [root, setRoot] = useState(categories.find((c) => c.id === initial.categoryId)?.parentId ?? "");
  const [uploading, setUploading] = useState(0);
  const { busy, error, run, setError } = useAction();
  const set = <K extends keyof PostValues>(k: K, value: PostValues[K]) => setV((old) => ({ ...old, [k]: value }));

  useEffect(() => {
    if (!editId && v !== initial) try { localStorage.setItem(DRAFT, JSON.stringify(v)); } catch { /* التخزين ممتلئ أو ممنوع */ }
  }, [v, editId, initial]);

  const category = categories.find((c) => c.id === v.categoryId);
  const parent = categories.find((c) => c.id === root);
  const priced = v.priceType !== "free" && v.priceType !== "contact";
  const err = (f: string) => (error?.field?.split(".")[0] === f ? error.message : undefined);

  async function addPhotos(files: FileList | null) {
    const chosen = [...(files ?? [])].slice(0, LIMITS.photos - v.photos.length);
    setUploading(chosen.length);
    for (const file of chosen) {
      try {
        const form = new FormData();
        form.append("file", await shrink(file), "photo.jpg");
        const photo = await api<Photo>("/photos", "POST", form);
        setV((old) => ({ ...old, photos: [...old.photos, photo] }));
      } catch (e) {
        toast((e as Error).message);
      }
      setUploading((n) => n - 1);
    }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const { place, photos, price, ...rest } = v;
    const body = { ...rest, price: priced && price ? Number(price) : null, condition: v.condition || null, categoryId: v.categoryId || undefined, placeId: place?.id, photoIds: photos.map((p) => p.id) };
    void run(() => api<{ id: number; status: string }>(editId ? `/listings/${editId}` : "/listings", editId ? "PUT" : "POST", body), (r) => {
      if (!editId) localStorage.removeItem(DRAFT);
      toast(r.status === "pending" ? "استلمنا إعلانك، وسيظهر بعد مراجعة سريعة" : editId ? "حُفظت التعديلات" : "إعلانك متاح الآن");
      router.push(`/listing/${r.id}`);
      router.refresh();
    });
  }
  useEffect(() => { if (error) document.querySelector("[role=alert]")?.scrollIntoView({ block: "center" }); }, [error]);

  const box = "card p-5 md:p-6";
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h1 className="text-3xl">{editId ? "تعديل الإعلان" : "أضف إعلانك"}</h1>
      {restored && <p className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-soft px-4 py-2">أكملنا لك من حيث توقفت.<button type="button" onClick={onDiscard} className="link min-h-11">ابدأ من جديد</button></p>}

      <section className={box}>
        <h2 className="text-lg">الصور</h2>
        <p className="mb-3 text-sm text-muted">حتى {LIMITS.photos} صور. الإعلان المصوّر أوضح للمشتري. الصورة الأولى هي الغلاف.</p>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {v.photos.map((p, i) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumb} alt={`الصورة ${i + 1}`} className="size-full object-cover" />
              {i === 0
                ? <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-center text-xs font-semibold text-white">الغلاف</span>
                : <button type="button" onClick={() => set("photos", [p, ...v.photos.filter((x) => x !== p)])} aria-label={`اجعل الصورة ${i + 1} غلافًا`} className="absolute start-1 bottom-1 grid size-10 place-items-center rounded-full bg-black/60 text-white"><Star className="size-4" /></button>}
              <button type="button" onClick={() => set("photos", v.photos.filter((x) => x !== p))} aria-label={`احذف الصورة ${i + 1}`} className="absolute end-1 top-1 grid size-10 place-items-center rounded-full bg-black/60 text-white"><X className="size-4" /></button>
            </li>
          ))}
          {Array.from({ length: uploading }, (_, i) => <li key={`u${i}`} role="status" className="grid aspect-square animate-pulse place-items-center rounded-2xl bg-soft text-sm text-brand">جارٍ الرفع…</li>)}
          {v.photos.length + uploading < LIMITS.photos && (
            <li>
              <label className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-field text-center text-sm font-semibold text-brand hover:bg-soft has-focus-visible:outline-3 has-focus-visible:outline-brand">
                <span><ImagePlus className="mx-auto mb-1 size-7" aria-hidden />أضف صورًا</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
            </li>
          )}
        </ul>
        <FieldError>{err("photoIds")}</FieldError>
      </section>

      <section className={box}>
        <h2 className="mb-3 text-lg">القسم</h2>
        {!root ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {categories.filter((c) => !c.parentId).map((c) => <li key={c.id}><button type="button" onClick={() => { setRoot(c.id); setV((o) => ({ ...o, categoryId: "", attributes: {} })); }} className="flex h-full min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-soft p-2 text-center text-sm leading-snug font-semibold"><CategoryIcon name={c.icon} className="size-7 text-brand" />{c.nameAr}</button></li>)}
          </ul>
        ) : (
          <>
            <button type="button" onClick={() => { setRoot(""); set("categoryId", ""); }} className="link mb-2 flex min-h-11 items-center gap-1"><ChevronRight className="size-5" aria-hidden />{parent?.nameAr}: تغيير القسم</button>
            <div role="group" aria-label="القسم الفرعي" className="flex flex-wrap gap-2">
              {categories.filter((c) => c.parentId === root).map((c) => <button key={c.id} type="button" aria-pressed={v.categoryId === c.id} onClick={() => setV((o) => ({ ...o, categoryId: c.id, attributes: {} }))} className="chip">{c.nameAr}</button>)}
            </div>
          </>
        )}
        <FieldError>{err("categoryId")}</FieldError>
      </section>

      <section className={`${box} space-y-4`}>
        <h2 className="text-lg">التفاصيل</h2>
        <label className="block font-semibold">
          <span className="flex justify-between">عنوان الإعلان<span className="text-sm font-normal text-muted">{v.title.length} من {LIMITS.title}</span></span>
          <input value={v.title} maxLength={LIMITS.title} onChange={(e) => set("title", e.target.value)} placeholder="مثال: كيا ريو 2011 أوتوماتيك" aria-invalid={Boolean(err("title"))} className="input mt-1 font-normal" />
          <FieldError>{err("title")}</FieldError>
        </label>
        {category && category.fields.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {category.fields.map((f) => (
              <label key={f.key} className="block font-semibold">{f.label}{f.type === "number" && f.unit ? ` (${f.unit})` : ""}
                {f.type === "select"
                  ? <select value={v.attributes[f.key] ?? ""} onChange={(e) => set("attributes", { ...v.attributes, [f.key]: e.target.value })} className="input mt-1 font-normal"><option value="">غير محدد</option>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
                  : <input inputMode="numeric" value={v.attributes[f.key] ?? ""} onChange={(e) => set("attributes", { ...v.attributes, [f.key]: onlyDigits(e.target.value) })} className="input mt-1 font-normal" />}
              </label>
            ))}
          </div>
        )}
        {parent && !parent.noCondition && (
          <fieldset><legend className="mb-1 font-semibold">الحالة</legend><div className="flex flex-wrap gap-2">{Object.entries(CONDITIONS).map(([k, l]) => <button key={k} type="button" aria-pressed={v.condition === k} onClick={() => set("condition", v.condition === k ? "" : (k as Condition))} className="chip">{l}</button>)}</div></fieldset>
        )}
        <label className="block font-semibold">الوصف
          <textarea rows={6} value={v.description} maxLength={LIMITS.description} onChange={(e) => set("description", e.target.value)} placeholder="اذكر الحالة والعيوب إن وجدت وسبب البيع وما يشمله السعر." aria-invalid={Boolean(err("description"))} className="input mt-1 font-normal" />
          <FieldError>{err("description")}</FieldError>
        </label>
      </section>

      <section className={`${box} space-y-4`}>
        <h2 className="text-lg">السعر</h2>
        <div role="group" aria-label="طريقة التسعير" className="flex flex-wrap gap-2">{Object.entries(PRICE_TYPES).map(([k, l]) => <button key={k} type="button" aria-pressed={v.priceType === k} onClick={() => set("priceType", k as PriceType)} className="chip">{l}</button>)}</div>
        {priced && (
          <div className="flex gap-2">
            <label className="flex-1"><span className="sr-only">السعر</span><input inputMode="numeric" value={v.price.replace(/\B(?=(\d{3})+(?!\d))/g, ",")} onChange={(e) => set("price", onlyDigits(e.target.value).slice(0, 12))} placeholder={v.priceType === "exchange" ? "القيمة التقريبية (اختياري)" : "السعر"} aria-invalid={Boolean(err("price"))} className="input" /></label>
            <label><span className="sr-only">العملة</span><select value={v.currency} onChange={(e) => set("currency", e.target.value as Currency)} className="input">{Object.entries(CURRENCIES).map(([k, c]) => <option key={k} value={k}>{c.hint}</option>)}</select></label>
          </div>
        )}
        {priced && v.currency === "SYP" && <p className="text-sm text-muted">اكتب السعر بالليرة الجديدة، أي بعد حذف الصفرين.</p>}
        <FieldError>{err("price")}</FieldError>
      </section>

      <section className={`${box} space-y-4`}>
        <h2 className="text-lg">المكان والتواصل</h2>
        <div><PlacePicker value={v.place} onChange={(p) => set("place", p)} invalid={Boolean(err("placeId"))} /><FieldError>{err("placeId")}</FieldError></div>
        <label className="block font-semibold">رقم الجوال (اختياري)
          <input type="tel" dir="ltr" autoComplete="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} placeholder="09xxxxxxxx" aria-invalid={Boolean(err("phone"))} className="input mt-1 font-normal" />
          <span className="mt-1 block text-sm font-normal text-muted">يظهر فقط لمن سجّل الدخول وطلب رؤيته. من دون رقم يراسلك المشترون داخل متاح.</span>
          <FieldError>{err("phone")}</FieldError>
        </label>
        {v.phone && <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={v.whatsapp} onChange={(e) => set("whatsapp", e.target.checked)} className="size-5 accent-[var(--fill)]" />الرقم متاح على واتساب</label>}
      </section>

      {error && !["photoIds", "categoryId", "title", "description", "price", "placeId", "phone"].includes(error.field?.split(".")[0] ?? "") && <FieldError>{error.message}</FieldError>}
      <button disabled={busy || uploading > 0} onClick={() => setError(null)} className="btn btn-fill min-h-13 w-full text-lg">{busy ? "جارٍ النشر…" : uploading ? "انتظر اكتمال الصور…" : editId ? "حفظ التعديلات" : "انشر الإعلان مجانًا"}</button>
    </form>
  );
}

const onlyDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");
