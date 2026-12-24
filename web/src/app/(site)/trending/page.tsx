import Link from "next/link";
import { GRID, ListingCard } from "@/components/listing-card";
import { Empty } from "@/components/ui";
import { flat, searchHref } from "@/lib/query";
import { getCategories } from "@/server/catalog";
import { trending } from "@/server/listings";
import { currentUser } from "@/server/session";

export const metadata = { title: "الأكثر مشاهدة", description: "أكثر الإعلانات مشاهدة في متاح خلال آخر سبعة أيام.", alternates: { canonical: "/trending" } };

export default async function TrendingPage({ searchParams }: PageProps<"/trending">) {
  const { category } = flat(await searchParams);
  const user = await currentUser();
  const [items, categories] = await Promise.all([trending(user?.id ?? null, 50, { category }), getCategories()]);
  const roots = categories.filter((c) => !c.parentId);
  return (
    <div className="wrap pt-8 md:pt-12">
      <h1 className="text-3xl md:text-4xl">الأكثر مشاهدة</h1>
      <p className="mt-1 text-muted">ترتيب إعلانات متاح بحسب عدد من شاهدها في آخر سبعة أيام.</p>
      <nav aria-label="الأقسام" className="rail mt-4">
        <Link href="/trending" className="chip" aria-current={category ? undefined : "page"}>الكل</Link>
        {roots.map((c) => <Link key={c.id} href={searchHref({ category: c.id }, "/trending")} className="chip" aria-current={category === c.id ? "page" : undefined}>{c.nameAr}</Link>)}
      </nav>
      {items.length
        ? <div className={GRID}>{items.map((l, i) => <ListingCard key={l.id} listing={l} rank={i + 1} eager={i < 4} />)}</div>
        : <Empty title="لا يوجد ترتيب هنا بعد" text="يظهر الإعلان في هذه القائمة عندما يبدأ الناس بمشاهدته." href="/search" action="تصفّح كل الإعلانات" />}
    </div>
  );
}
