"use client";
import { useState } from "react";
import { formatNumber } from "@shared/format";
import { salesTax, TAX_KINDS, type TaxKind } from "@shared/property-money";
import { SourceLinks } from "./guide";

export function GuideTax() {
  const [kind, setKind] = useState<TaxKind>("home");
  const [text, setText] = useState("");
  const [familyGift, setGift] = useState(false);
  const [discounted, setDiscounted] = useState(false);
  const value = Number(text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, ""));
  const r = salesTax({ kind, value, familyGift, discounted });
  const line = (label: string, n: number, strong = false) => <div className="flex justify-between gap-4 border-b py-2.5 last:border-0"><dt className={strong ? "font-semibold" : "text-muted"}>{label}</dt><dd className={strong ? "font-display text-xl font-semibold text-brand" : "font-semibold"}>{formatNumber(n)}</dd></div>;
  return (
    <div className="space-y-5">
      <form onSubmit={(e) => e.preventDefault()} className="card space-y-4 p-5">
        <label className="block font-semibold">نوع العقار
          <select value={kind} onChange={(e) => setKind(e.target.value as TaxKind)} className="input mt-1 font-normal">{Object.entries(TAX_KINDS).map(([k, t]) => <option key={k} value={k}>{t.label} ({t.percent}%)</option>)}</select>
        </label>
        <div>
          <label className="block font-semibold">القيمة الرائجة لدى المالية بالليرة
            <input value={text && formatNumber(value)} onChange={(e) => setText(e.target.value.slice(0, 18))} inputMode="numeric" aria-describedby="value-hint" className="input mt-1 font-normal" />
          </label>
          <p id="value-hint" className="mt-1 text-sm text-muted">تسأل عنها مديرية المالية برقم العقار، وهي غير سعر العقد.</p>
        </div>
        {kind === "home" && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={discounted} onChange={(e) => setDiscounted(e.target.checked)} className="size-5 shrink-0 accent-[var(--fill)]" />الرقم يشمل تخفيض السكني 30%</label>}
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={familyGift} onChange={(e) => setGift(e.target.checked)} className="size-5 shrink-0 accent-[var(--fill)]" />هبة لأحد الأبوين أو الأبناء أو الزوجين</label>
      </form>
      {value > 0 && (
        <section aria-live="polite" className="card p-5">
          <h2 className="mb-1 text-lg">التقدير بالليرة</h2>
          <dl>{r.base !== value && line("القيمة بعد تخفيض 30%", r.base)}{line(`ضريبة البيع${familyGift ? " (15% من النسبة)" : ` ${r.percent}%`}`, r.tax)}{line("رسم التسجيل 0.1%", r.registration)}{line("المجموع التقريبي", r.total, true)}</dl>
        </section>
      )}
      <section className="card space-y-2 p-5">
        <h2 className="text-lg">ما لا يشمله التقدير</h2>
        <ul className="list-disc space-y-1 ps-5 marker:text-brand">
          <li>الرسوم المحلية والطوابع وأجور المحامي.</li>
          <li>غرامة 10% إن تأخر التصريح عن البيع أكثر من 30 يومًا.</li>
          <li>أُعلن في 2025 مشروع ضريبة جديد، ولم نجد ما يؤكد صدوره. اسأل مديرية المالية قبل الاعتماد على الرقم.</li>
        </ul>
        <SourceLinks ids={["salesTax", "resumed", "fees"]} />
      </section>
    </div>
  );
}
