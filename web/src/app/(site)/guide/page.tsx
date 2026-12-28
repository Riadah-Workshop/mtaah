import { Calculator, ChartNoAxesColumn, ChevronLeft, FileSearch } from "lucide-react";
import Link from "next/link";
import { GuideNote, SourceLinks } from "@/components/guide";
import { GuideAsk } from "@/components/guide-ask";
import { DOCUMENTS, STEPS } from "@shared/property-guide";

export const metadata = { title: "المرشد العقاري", description: "افحص الطابو والوكالة وحكم المحكمة والعقد القطعي وفق القانون السوري، واحسب ضريبة البيع، واعرف سعر العقار في منطقتك.", alternates: { canonical: "/guide" } };

const TOOLS = [
  { href: "/guide/check", Icon: FileSearch, title: "افحص أوراق العقار", text: "أجب عن أسئلة قصيرة، وتعرف ما يمنع البيع وما الذي تفعله." },
  { href: "/guide/value", Icon: ChartNoAxesColumn, title: "اعرف سعر المنطقة", text: "سعر المتر أو الدونم من الإعلانات المعروضة، بحسب نوع العقار." },
  { href: "/guide/tax", Icon: Calculator, title: "احسب ضريبة البيع", text: "تقدير الضريبة ورسم التسجيل وفق القانون 15 لعام 2021." },
];

export default function GuidePage() {
  return (
    <div className="wrap space-y-10 pt-8 md:space-y-14 md:pt-12">
      <header className="max-w-3xl">
        <h1 className="text-3xl md:text-4xl">المرشد العقاري</h1>
        <p className="mt-1 mb-5 text-lg text-muted">لكل من يشتري عقارًا في سوريا أو يبيعه: ما الذي تثبته الأوراق، وما الذي ينقصها، وكم الضريبة والسعر.</p>
        <GuideNote />
      </header>
      <ul className="grid gap-4 md:grid-cols-3">
        {TOOLS.map(({ href, Icon, title, text }) => (
          <li key={href}>
            <Link href={href} className="card flex h-full items-start gap-4 p-5 hover:border-brand">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-soft text-brand"><Icon className="size-6" aria-hidden /></span>
              <span className="min-w-0 flex-1"><span className="block font-display text-lg font-semibold">{title}</span><span className="block text-muted">{text}</span></span>
              <ChevronLeft className="mt-3 size-5 shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="mb-3 text-2xl">اسأل المرشد</h2>
        <GuideAsk />
      </section>
      <section className="grid gap-6 md:grid-cols-2">
        {([["buyer", "خطوات المشتري"], ["seller", "خطوات البائع"]] as const).map(([k, title]) => (
          <div key={k} className="card p-5 md:p-6">
            <h2 className="mb-4 text-xl">{title}</h2>
            <ol className="space-y-4">
              {STEPS[k].map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-soft font-display font-semibold text-brand">{i + 1}</span>
                  <div><h3 className="font-semibold">{s.title}</h3><p className="text-muted">{s.text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <section>
        <h2 className="text-2xl">وثائق الملكية من الأقوى إلى الأضعف</h2>
        <ol className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {DOCUMENTS.map((d) => (
            <li key={d.title} className="card space-y-1 p-5">
              <h3 className="text-lg">{d.title}</h3>
              <p><strong>تثبت:</strong> {d.proves}</p>
              <p><strong>الخطر:</strong> {d.risk}</p>
              <SourceLinks ids={[d.source]} />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
