"use client";
import { SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CONDITIONS, CURRENCIES, PRICE_TYPES, type FieldDef } from "@shared/catalog";
import { searchHref } from "@/lib/query";
import { Sheet } from "./sheet";

type Props = { query: Record<string, string>; fields: FieldDef[]; noCondition: boolean; applied: number };

export function Filters(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <aside aria-label="المرشّحات">
      <button type="button" onClick={() => setOpen(true)} className="btn btn-line w-full lg:hidden">
        <SlidersHorizontal className="size-5" aria-hidden />تصفية النتائج{props.applied > 0 && ` (${props.applied})`}
      </button>
      <div className="card sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto p-5 max-lg:hidden"><FilterForm {...props} /></div>
      <Sheet open={open} onClose={() => setOpen(false)} title="تصفية النتائج"><FilterForm {...props} onDone={() => setOpen(false)} /></Sheet>
    </aside>
  );
}

function FilterForm({ query, fields, noCondition, onDone }: Props & { onDone?: () => void }) {
  const router = useRouter();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]));
    if (!form.min && !form.max && !query.sort?.startsWith("price")) delete form.currency;
    const { q = "", category = "", place = "", sort = "" } = query;
    router.push(searchHref({ q, category, place, sort, ...form }));
    onDone?.();
  }
  const range = (name: string, unit?: string) => (
    <div className="flex items-center gap-2">
      <input name={`${name}min`} inputMode="numeric" aria-label="من" placeholder="من" defaultValue={query[`${name}min`]} className="input min-w-0" />
      <input name={`${name}max`} inputMode="numeric" aria-label="إلى" placeholder="إلى" defaultValue={query[`${name}max`]} className="input min-w-0" />
      {unit && <span className="shrink-0 text-sm text-muted">{unit}</span>}
    </div>
  );
  const select = (name: string, label: string, options: [string, string][]) => (
    <label className="block font-semibold">{label}
      <select name={name} defaultValue={query[name] ?? ""} className="input mt-1 font-normal"><option value="">الكل</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-1 font-semibold">السعر</legend>
        {range("")}
        <div className="mt-2 flex gap-2">
          {Object.entries(CURRENCIES).map(([k, c]) => <label key={k} className="chip flex-1 justify-center text-sm"><input type="radio" name="currency" value={k} defaultChecked={(query.currency ?? "SYP") === k} className="sr-only" />{c.hint}</label>)}
        </div>
      </fieldset>
      {fields.map((f) => f.type === "number"
        ? <fieldset key={f.key}><legend className="mb-1 font-semibold">{f.label}</legend>{range(`f.${f.key}.`, f.unit)}</fieldset>
        : <div key={f.key}>{select(`f.${f.key}`, f.label, (f.options ?? []).map((o) => [o, o]))}</div>)}
      {!noCondition && select("condition", "الحالة", Object.entries(CONDITIONS))}
      {select("price", "طريقة التسعير", Object.entries(PRICE_TYPES))}
      <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="photos" value="1" defaultChecked={query.photos === "1"} className="size-5 accent-[var(--fill)]" />إعلانات مع صور فقط</label>
      <button className="btn btn-fill sticky bottom-0 w-full">عرض النتائج</button>
    </form>
  );
}
