"use client";
import { ChevronDown, ChevronLeft, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { normalizeArabic } from "@shared/format";
import type { Place } from "@shared/types";
import { api } from "@/lib/client";
import { Sheet } from "./sheet";

export type PickedPlace = { id: string; name: string };
type Found = Place & { path?: string };
const ROOT = { key: "", items: [] as Found[] };

/** محافظة ثم مدينة ثم حي أو قرية، مع بحث في كل المستويات. يمكن التوقف عند أي مستوى. */
export function PlacePicker({ value, onChange, anywhere, className = "input", invalid }: {
  value: PickedPlace | null; onChange: (p: PickedPlace | null) => void; anywhere?: boolean; className?: string; invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [trail, setTrail] = useState<Place[]>([]);
  const [q, setQ] = useState("");
  const [loaded, setLoaded] = useState(ROOT);
  const [failed, setFailed] = useState("");
  const here = trail.at(-1);
  const needle = normalizeArabic(q);
  const searching = !here && needle.length >= 2;
  const key = searching ? `search=${encodeURIComponent(needle)}` : here ? `parent=${here.id}` : "top";

  useEffect(() => {
    if (!open) return;
    let stale = false;
    const timer = setTimeout(() => {
      api<{ items: Found[] }>(`/places?${key}`).then(
        (r) => { if (!stale) { setLoaded({ key, items: r.items }); setFailed(""); } },
        (e: Error) => { if (!stale) setFailed(e.message); },
      );
    }, searching ? 250 : 0);
    return () => { stale = true; clearTimeout(timer); };
  }, [open, key, searching]);

  const close = () => { setOpen(false); setTrail([]); setQ(""); };
  const choose = (p: PickedPlace | null) => { onChange(p); close(); };
  const ready = loaded.key === key;
  // داخل المدينة يُرشَّح ما حُمّل مسبقًا بلا طلب جديد
  const items = !searching && needle ? loaded.items.filter((p) => normalizeArabic(p.nameAr).includes(needle)) : loaded.items;
  const row = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-start hover:bg-soft";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`${className} ${invalid ? "border-bad" : ""} flex items-center gap-2 text-start`}>
        <MapPin className="size-5 shrink-0 text-brand" aria-hidden />
        <span className={`min-w-0 flex-1 truncate ${value ? "" : "text-muted"}`}>{value?.name ?? (anywhere ? "كل سوريا" : "اختر المحافظة ثم المدينة")}</span>
        <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
      </button>
      <Sheet open={open} onClose={close} title={here ? here.nameAr : "أين؟"}>
        <label className="relative mb-3 block">
          <span className="sr-only">ابحث عن منطقة</span>
          <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input ps-11" placeholder={here ? `ابحث في ${here.nameAr}` : "اكتب اسم مدينة أو حي أو قرية"} />
        </label>
        {here && (
          <button type="button" onClick={() => { setTrail(trail.slice(0, -1)); setQ(""); }} className={`${row} font-semibold text-brand`}>
            <ChevronLeft className="size-5 rotate-180" aria-hidden />رجوع
          </button>
        )}
        {!needle && (here
          ? <button type="button" onClick={() => choose({ id: here.id, name: here.nameAr })} className={`${row} font-semibold`}>{anywhere ? `كل ${here.nameAr}` : `${here.nameAr} (دون تحديد منطقة أدق)`}</button>
          : anywhere && <button type="button" onClick={() => choose(null)} className={`${row} font-semibold`}>كل سوريا</button>)}
        {failed && <p role="alert" className="p-3 text-bad">{failed}</p>}
        {!ready && !failed && <p className="p-3 text-muted">جارٍ التحميل…</p>}
        {ready && !items.length && needle && <p className="p-3 text-muted">لا توجد منطقة بهذا الاسم. جرّب اسمًا أقصر أو اختر المدينة الأقرب.</p>}
        {ready && (
          <ul>
            {items.map((p) => (
              <li key={p.id}>
                <button type="button" className={row} onClick={() => { if (p.childCount && !searching) { setTrail([...trail, p]); setQ(""); } else choose({ id: p.id, name: p.nameAr }); }}>
                  <span className="min-w-0 flex-1 py-1.5">{p.nameAr}{p.path && <span className="block text-sm text-muted">{p.path}</span>}</span>
                  {p.childCount > 0 && !searching && <ChevronLeft className="size-4 text-muted" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </>
  );
}
