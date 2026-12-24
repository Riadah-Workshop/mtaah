import Link from "next/link";
import { DailyBars, Ranking } from "@/components/admin-charts";
import { formatNumber } from "@shared/format";
import { overview } from "@/server/admin";
import { requireAdmin } from "@/server/require-admin";

export default async function OverviewPage() {
  await requireAdmin();
  const o = await overview();
  const todo = [
    { n: o.pending, label: "إعلانات تنتظر المراجعة", href: "/admin/listings?status=pending" },
    { n: o.openReports, label: "بلاغات مفتوحة", href: "/admin/reports" },
    { n: o.openContacts, label: "رسائل تواصل", href: "/admin/contact" },
  ];
  const stats = [["إعلانات متاحة", o.active], ["نُشرت هذا الأسبوع", o.newListings], ["بيعت", o.sold], ["الأعضاء", o.users], ["انضموا هذا الأسبوع", o.newUsers], ["رسائل هذا الأسبوع", o.messages]] as const;
  return (
    <>
      <h1 className="mb-5 text-2xl md:text-3xl">نظرة عامة</h1>
      <section aria-label="يحتاج إلى إجراء" className="mb-6 grid gap-3 sm:grid-cols-3">
        {todo.map((x) => <Link key={x.href} href={x.href} className={`flex items-center justify-between gap-3 rounded-2xl px-5 py-4 font-semibold ${x.n ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok"}`}>{x.label}<span className="font-display text-2xl">{x.n ? formatNumber(x.n) : "لا شيء"}</span></Link>)}
      </section>
      <dl className="card mb-6 grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-3 xl:grid-cols-6">
        {stats.map(([label, n]) => <div key={label} className="flex flex-col-reverse bg-surface p-5"><dt className="text-sm text-muted">{label}</dt><dd className="font-display text-3xl font-semibold">{formatNumber(n)}</dd></div>)}
      </dl>
      <div className="card mb-6 p-5 md:p-6"><DailyBars title="الإعلانات الجديدة في آخر 14 يومًا" data={o.byDay} /></div>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5 md:p-6"><Ranking title="الإعلانات المتاحة حسب القسم" data={o.top} /></div>
        <div className="card p-5 md:p-6"><Ranking title="الإعلانات المتاحة حسب المحافظة" data={o.places} /></div>
      </div>
    </>
  );
}
