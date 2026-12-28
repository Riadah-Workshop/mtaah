import { ChevronLeft, Scale } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/icons";
import { GRID, ListingCard, Rail } from "@/components/listing-card";
import { LoadMore } from "@/components/load-more";
import { SearchBox } from "@/components/search-box";
import { Empty, SectionHead } from "@/components/ui";
import { jsonLd } from "@/lib/seo";
import { env } from "@/lib/env";
import { getCategories } from "@/server/catalog";
import { home } from "@/server/listings";
import { currentUser } from "@/server/session";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const user = await currentUser();
  const [data, categories] = await Promise.all([home(user?.id ?? null), getCategories()]);
  return (
    <>
      {jsonLd({ "@context": "https://schema.org", "@type": "WebSite", name: "متاح", url: env.APP_URL, inLanguage: "ar", potentialAction: { "@type": "SearchAction", target: `${env.APP_URL}/search?q={q}`, "query-input": "required name=q" } })}
      <section className="on-deep relative overflow-hidden bg-deep text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mark.svg" alt="" className="pointer-events-none absolute -end-16 -top-10 w-80 opacity-[0.13] brightness-0 invert md:end-[4%] md:w-[30rem]" />
        <div className="wrap relative pt-10 pb-8 md:pt-16 md:pb-14">
          <h1 className="text-3xl md:text-5xl">كل ما تبحث عنه <span className="text-accent">متاح</span></h1>
          <p className="mt-2 mb-6 max-w-xl text-lg md:mt-4">بيع واشترِ وبادل في {data.totals.governorates} محافظة سورية، مجانًا ومن دون وسيط.</p>
          <div className="max-w-3xl"><SearchBox /></div>
        </div>
      </section>

      <div className="wrap flex flex-col gap-10 pt-6 md:gap-14 md:pt-10">
        <section aria-label="الأقسام">
          <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-5 md:grid-cols-7">
            {categories.filter((c) => !c.parentId).map((c) => (
              <li key={c.id}>
                <Link href={`/search?category=${c.id}`} className="group flex flex-col items-center gap-2 text-center text-sm font-semibold md:text-base">
                  <span className="grid size-15 place-items-center rounded-[1.25rem] bg-soft text-brand transition-colors group-hover:bg-fill group-hover:text-white md:size-18"><CategoryIcon name={c.icon} className="size-7 md:size-8" strokeWidth={1.8} /></span>
                  <span className="leading-snug">{c.nameAr}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Link href="/guide" className="card group flex items-center gap-4 p-5 hover:border-brand">
          <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-soft text-brand"><Scale className="size-7" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-semibold md:text-xl">تشتري عقارًا أو تبيعه؟</span>
            <span className="block text-muted">افحص الطابو والوكالة والعقد وفق القانون السوري، واعرف الضريبة وسعر المنطقة. مجانًا.</span>
          </span>
          <ChevronLeft className="size-5 shrink-0 text-muted" aria-hidden />
        </Link>

        {data.trending.length > 0 && <section><SectionHead title="الأكثر مشاهدة هذا الأسبوع" href="/trending" /><Rail items={data.trending} ranked /></section>}
        {data.free.length > 0 && <section><SectionHead title="متاح مجانًا" href="/search?price=free" /><Rail items={data.free} /></section>}

        <section>
          <SectionHead title="متاح الآن" href="/search" />
          {data.latest.items.length
            ? <div className={GRID}>{data.latest.items.map((l) => <ListingCard key={l.id} listing={l} />)}<LoadMore query={{}} cursor={data.latest.nextCursor} /></div>
            : <Empty title="كن أول من ينشر" text="لا توجد إعلانات بعد. أضف إعلانك الأول في أقل من دقيقتين." href="/post" action="أضف إعلانك" />}
        </section>
      </div>
    </>
  );
}
