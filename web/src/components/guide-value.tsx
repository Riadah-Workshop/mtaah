"use client";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { CURRENCIES } from "@shared/catalog";
import { countListings, formatNumber } from "@shared/format";
import { PUBLISHED_PRICES, searchLinks, unitName, VALUE_TYPES } from "@shared/property-money";
import type { MarketValue } from "@shared/types";
import { api, useAction } from "@/lib/client";
import { SourceLinks } from "./guide";
import { PlacePicker, type PickedPlace } from "./place-picker";
import { FieldError } from "./ui";

export function GuideValue({ initialType, initialPlace }: { initialType: string; initialPlace: PickedPlace | null }) {
  const [type, setType] = useState(initialType);
  const [place, setPlace] = useState(initialPlace);
  const [size, setSize] = useState("");
  const [shown, setShown] = useState<{ type: string; place: string; value: MarketValue } | null>(null);
  const { busy, error, run } = useAction();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (place) void run(() => api<MarketValue>(`/guide/value?type=${type}&place=${place.id}`), (value) => setShown({ type, place: place.name, value }));
  };
  const area = Number(size.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))) || 0;
  const v = shown?.value;
  const links = shown && searchLinks(shown.type, shown.place);
  const published = shown?.type === "apartments" && v ? PUBLISHED_PRICES[v.governorateId] : undefined;
  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="card grid gap-4 p-5 md:grid-cols-2">
        <label className="block font-semibold">نوع العقار
          <select value={type} onChange={(e) => setType(e.target.value)} className="input mt-1 font-normal">{Object.entries(VALUE_TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select>
        </label>
        <div><p className="mb-1 font-semibold">المنطقة</p><PlacePicker value={place} onChange={setPlace} /></div>
        <label className="block font-semibold">المساحة بالمتر المربع (اختياري)
          <input value={size} onChange={(e) => setSize(e.target.value)} inputMode="numeric" maxLength={9} className="input mt-1 font-normal" />
        </label>
        <div className="flex items-end"><button disabled={busy || !place} className="btn btn-fill w-full">{busy ? "جارٍ الحساب…" : "اعرف السعر"}</button></div>
        <FieldError>{error?.message}</FieldError>
      </form>

      <div aria-live="polite" className="space-y-5">
        {v?.estimates.map((e) => {
          const money = (n: number) => `${formatNumber(n)} ${CURRENCIES[e.currency].label}`;
          return (
            <section key={e.currency} className="card p-5">
              <h2 className="text-lg">سعر {unitName(v.unit)} في {e.place}</h2>
              <p className="mt-1 font-display text-3xl font-semibold text-brand">{money(e.mid)}</p>
              <p>أغلب المعروض بين <strong>{money(e.low)}</strong> و<strong>{money(e.high)}</strong>.</p>
              {area > 0 && <p className="mt-2">لمساحة {formatNumber(area)} م²: نحو <strong>{money((e.mid * area) / v.unit)}</strong>، والمعتاد بين {money((e.low * area) / v.unit)} و{money((e.high * area) / v.unit)}.</p>}
              <p className="mt-2 text-sm text-muted">من {countListings(e.listings)} في متاح خلال آخر سنة{e.place !== v.place && `. إعلانات ${v.place} لا تكفي، فوسّعنا النطاق`}. هذا سعر معروض، والثمن النهائي يتغير بعد التفاوض.</p>
            </section>
          );
        })}
        {v && !v.estimates.length && (
          <section className="card p-5">
            <h2 className="text-lg">الإعلانات لا تكفي لتقدير السعر</h2>
            <p>نحتاج إلى 5 إعلانات على الأقل من 3 بائعين، ولم نجد هذا العدد في {v.place} وما حولها. ابحث في المصادر أدناه، أو اسأل أكثر من مكتب عقاري في المنطقة.</p>
          </section>
        )}
        {published && (
          <section className="card p-5">
            <h2 className="text-lg">مؤشر من خارج متاح</h2>
            <p>وسيط سعر متر الشقق المعروضة في {published.city}: <strong>{formatNumber(published.usd)} دولار</strong>{published.note && ` (${published.note})`}.</p>
            <SourceLinks ids={["prices"]} />
          </section>
        )}
        {links && (
          <section className="card p-5">
            <h2 className="text-lg">ابحث عن أسعار أخرى</h2>
            <p className="text-muted">يفتح كل زر بحثًا جاهزًا عن {VALUE_TYPES[shown.type].label} في {shown.place}.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {([["Google", links.google], ["Facebook", links.facebook]] as const).map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-line">ابحث في {name}<ExternalLink className="size-4" aria-hidden /></a>)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
