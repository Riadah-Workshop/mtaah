import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { Filters } from "@/components/filters";
import { CategoryIcon } from "@/components/icons";
import { ListingCard } from "@/components/listing-card";
import { LoadMore } from "@/components/load-more";
import { SaveSearch } from "@/components/save-search";
import { SearchBox } from "@/components/search-box";
import { Empty } from "@/components/ui";
import { CONDITIONS, PRICE_TYPES, SORTS } from "@shared/catalog";
import { countListings as say } from "@shared/format";
import type { Category } from "@shared/types";
import { flat, searchHref } from "@/lib/query";
import { getCategories, placeChain } from "@/server/catalog";
import { countListings, searchListings } from "@/server/listings";
import { parseSearch } from "@/server/search";
import { currentUser } from "@/server/session";

const describe = (q: Record<string, string>, category?: Category, place?: string) =>
  `${q.q ? `نتائج «${q.q}»` : (category?.nameAr ?? "كل الإعلانات")}${q.q && category ? ` في ${category.nameAr}` : ""}${place ? ` في ${place}` : ""}`;

async function load(searchParams: PageProps<"/search">["searchParams"]) {
  const query = flat(await searchParams);
  delete query.cursor;
  const [categories, chain] = await Promise.all([getCategories(), query.place ? placeChain(query.place) : []]);
  return { query, categories, category: categories.find((c) => c.id === query.category), place: chain.at(-1) };
}

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { query, category, place } = await load(searchParams);
  const title = describe(query, category, place?.nameAr);
  // تُفهرس صفحات الأقسام والمناطق فقط، لا كل تركيبة مرشّحات
  const indexable = Object.keys(query).every((k) => k === "category" || k === "place");
  return { title, description: `${title}: تصفّح الأسعار والصور وتواصل مع البائع مباشرة، مجانًا على متاح.`, alternates: { canonical: searchHref({ category: query.category, place: query.place }) }, robots: indexable ? undefined : { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { query, categories, category, place } = await load(searchParams);
  const user = await currentUser();
  const s = parseSearch(query);
  const [page, total] = await Promise.all([searchListings(s, user?.id ?? null), countListings(s, user?.id ?? null)]);
  const root = category?.parentId ? categories.find((c) => c.id === category.parentId) : category;
  const title = describe(query, category, place?.nameAr);
  const without = (...keys: string[]) => searchHref(Object.fromEntries(Object.entries(query).filter(([k]) => !keys.includes(k))));
  const fields = category?.fields ?? [];
  const applied = [
    query.q && { label: `«${query.q}»`, href: without("q") },
    place && { label: place.nameAr, href: without("place") },
    s.priceType && { label: PRICE_TYPES[s.priceType], href: without("price") },
    s.condition && { label: CONDITIONS[s.condition], href: without("condition") },
    (query.min || query.max) && { label: `السعر ${query.min ? `من ${query.min} ` : ""}${query.max ? `إلى ${query.max}` : ""}`, href: without("min", "max", "currency") },
    s.photos && { label: "مع صور", href: without("photos") },
    ...s.attrs.map((a) => {
      const f = fields.find((x) => x.key === a.key);
      return f && { label: `${f.label}: ${a.op === "min" ? "من " : a.op === "max" ? "حتى " : ""}${a.value}`, href: without(`f.${a.key}${a.op === "eq" ? "" : `.${a.op}`}`) };
    }),
  ].filter((x): x is { label: string; href: string } => Boolean(x));
  const cat = (id?: string) => searchHref({ ...Object.fromEntries(Object.entries(query).filter(([k]) => !k.startsWith("f."))), category: id });
  const listed = root ? categories.filter((c) => c.parentId === root.id) : categories.filter((c) => !c.parentId);

  return (
    <div className="wrap pt-4 md:pt-8">
      <SearchBox key={JSON.stringify(query)} query={query} place={place ? { id: place.id, name: place.nameAr } : null} />
      <nav aria-label="الأقسام" className="rail mt-4">
        {root ? <Link href={cat()} className="chip">كل الأقسام</Link> : null}
        {root && <Link href={cat(root.id)} className="chip" aria-current={category?.id === root.id ? "page" : undefined}><CategoryIcon name={root.icon} className="size-4" />{root.nameAr}</Link>}
        {listed.map((c) => <Link key={c.id} href={cat(c.id)} className="chip" aria-current={category?.id === c.id ? "page" : undefined}>{c.icon && <CategoryIcon name={c.icon} className="size-4" />}{c.nameAr}</Link>)}
      </nav>

      <div className="mt-2 grid gap-6 lg:grid-cols-[17rem_1fr]">
        <Filters key={`f${JSON.stringify(query)}`} query={query} fields={fields.filter((f) => f.filter)} noCondition={root?.noCondition ?? false} applied={applied.length} />
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div>
              <h1 className="text-2xl">{title}</h1>
              <p className="text-muted" aria-live="polite">{say(total)}</p>
            </div>
            <SaveSearch name={title.slice(0, 80)} query={Object.fromEntries(Object.entries(query).filter(([k]) => k !== "sort"))} />
          </div>
          {applied.length > 0 && (
            <ul className="mb-3 flex flex-wrap gap-2" aria-label="المرشّحات المطبّقة">
              {applied.map((a) => <li key={a.label}><Link href={a.href} className="chip border-transparent bg-soft text-sm font-semibold text-brand">{a.label}<X className="size-4" aria-label="إزالة" /></Link></li>)}
              <li><Link href={searchHref({ category: query.category })} className="link inline-block px-2 py-1.5 text-sm">مسح الكل</Link></li>
            </ul>
          )}
          <nav aria-label="الترتيب" className="rail">
            {Object.entries(SORTS).map(([k, label]) => <Link key={k} href={searchHref({ ...query, sort: k === "newest" ? undefined : k })} aria-current={s.sort === k ? "true" : undefined} className="chip text-sm">{label}</Link>)}
          </nav>
          {page.items.length
            ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">{page.items.map((l, i) => <ListingCard key={l.id} listing={l} eager={i < 4} />)}<LoadMore key={JSON.stringify(query)} query={query} cursor={page.nextCursor} /></div>
            : <Empty title="ليس متاحًا بعد" text="احفظ هذا البحث وسننبّهك فور نشر إعلان مطابق، أو خفّف المرشّحات ووسّع المنطقة." href={searchHref({ category: query.category })} action="مسح المرشّحات" />}
        </div>
      </div>
    </div>
  );
}
