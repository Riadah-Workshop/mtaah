import { formatNumber } from "@shared/format";

const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("ar-SY-u-nu-latn", { day: "numeric", month: "numeric" });

/** أعمدة يومية؛ القيمة تظهر عند المرور أو التركيز، والجدول البديل لقارئ الشاشة */
export function DailyBars({ data, title }: { data: { day: string; n: number }[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <figure>
      <figcaption className="mb-4 font-display text-lg font-semibold">{title}</figcaption>
      <div className="relative flex h-44 items-end border-b" aria-hidden>
        <span className="absolute inset-x-0 top-0 border-t border-dashed text-xs text-muted">{formatNumber(max)}</span>
        {data.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end justify-center">
            <div className="w-3/5 max-w-6 rounded-t-[4px] bg-brand transition-opacity group-hover:opacity-75" style={{ height: `${(d.n / max) * 100}%` }} />
            <span className="pointer-events-none absolute bottom-full z-10 -mb-8 rounded-lg bg-ink px-2.5 py-1 text-sm whitespace-nowrap text-bg opacity-0 group-hover:opacity-100">{dayLabel(d.day)}: <strong>{formatNumber(d.n)}</strong></span>
          </div>
        ))}
      </div>
      <div className="flex pt-1 text-xs text-muted" aria-hidden>{data.map((d, i) => <span key={d.day} className="flex-1 text-center">{i % 3 === 1 ? dayLabel(d.day) : ""}</span>)}</div>
      <table className="sr-only"><caption>{title}</caption><tbody>{data.map((d) => <tr key={d.day}><th scope="row">{dayLabel(d.day)}</th><td>{d.n}</td></tr>)}</tbody></table>
    </figure>
  );
}

export function Ranking({ data, title }: { data: { name: string; n: number }[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <figure>
      <figcaption className="mb-3 font-display text-lg font-semibold">{title}</figcaption>
      {!data.length && <p className="text-muted">لا بيانات بعد</p>}
      <dl className="space-y-2">
        {data.map((d) => (
          <div key={d.name} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3">
            <dt className="truncate" title={d.name}>{d.name}</dt>
            <dd aria-hidden className="h-3"><div className="h-full rounded-e-[4px] bg-brand" style={{ width: `${(d.n / max) * 100}%` }} /></dd>
            <dd className="font-semibold">{formatNumber(d.n)}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
