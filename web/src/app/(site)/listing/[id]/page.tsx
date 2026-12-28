import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ChevronLeft, Eye, Heart, MapPin, Scale, ShieldCheck } from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import { Gallery } from "@/components/gallery";
import { ContactSeller, ReportButton, ShareButton, ViewTracker } from "@/components/listing-actions";
import { ListingPhoto, Rail } from "@/components/listing-card";
import { OwnerActions } from "@/components/owner-actions";
import { Avatar, SectionHead, Stars, StatusTag } from "@/components/ui";
import { env } from "@/lib/env";
import { searchHref } from "@/lib/query";
import { jsonLd } from "@/lib/seo";
import { CONDITIONS, PRICE_TYPES } from "@shared/catalog";
import { presetFromListing } from "@shared/property-check";
import { valueTypeOf } from "@shared/property-money";
import { countListings, formatNumber, formatPrice, timeAgo } from "@shared/format";
import { getCategories } from "@/server/catalog";
import { ApiError } from "@/server/errors";
import { getListing, similarListings } from "@/server/listings";
import { currentUser } from "@/server/session";

const load = cache(async (raw: string) => {
  try {
    return await getListing(Number(raw), await currentUser());
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
});

export async function generateMetadata({ params }: PageProps<"/listing/[id]">): Promise<Metadata> {
  const l = await load((await params).id);
  const description = `${formatPrice(l)} في ${l.place}. ${l.description.replace(/\s+/g, " ").slice(0, 140)}`;
  return {
    title: l.title, description, alternates: { canonical: `/listing/${l.id}` }, robots: l.status === "active" ? undefined : { index: false },
    openGraph: { title: `${l.title} | ${formatPrice(l)}`, description, url: `/listing/${l.id}`, ...(l.photo && { images: [{ url: l.photo.url, width: l.photo.width, height: l.photo.height }] }) },
  };
}

export default async function ListingPage({ params }: PageProps<"/listing/[id]">) {
  const l = await load((await params).id);
  const user = await currentUser();
  const [similar, categories] = await Promise.all([similarListings(l, user?.id ?? null), getCategories()]);
  const category = categories.find((c) => c.id === l.categoryId);
  const root = categories.find((c) => c.id === category?.parentId);
  const facts = [
    ...(l.condition ? [{ key: "condition", label: "الحالة", value: CONDITIONS[l.condition] }] : []),
    ...l.attributes, { key: "place", label: "المكان", value: l.place }, { key: "id", label: "رقم الإعلان", value: String(l.id) },
  ];
  const contactable = l.status === "active" && !l.isOwner;
  const price = (
    <div>
      <p className="font-display text-3xl font-semibold text-brand">{formatPrice(l)}</p>
      {(l.priceType === "negotiable" || l.priceType === "exchange") && l.price !== null && <p className="font-semibold text-warn">{PRICE_TYPES[l.priceType]}</p>}
    </div>
  );
  return (
    <div className={`wrap md:pt-6 ${contactable ? "max-md:pb-20" : ""}`}>
      {l.status === "active" && <ViewTracker id={l.id} />}
      {jsonLd({
        "@context": "https://schema.org", "@type": "Product", name: l.title, description: l.description, sku: String(l.id), category: category?.nameAr, image: l.photos.map((p) => new URL(p.url, env.APP_URL).href),
        ...((l.price !== null || l.priceType === "free") && { offers: { "@type": "Offer", price: l.price ?? 0, priceCurrency: l.currency, url: `${env.APP_URL}/listing/${l.id}`, availability: `https://schema.org/${l.status === "active" ? "InStock" : "SoldOut"}` } }),
      })}
      <nav aria-label="مسار الصفحة" className="mb-3 hidden text-sm text-muted md:block">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link href="/" className="hover:underline">متاح</Link></li>
          {[root, category].map((c) => c && <li key={c.id} className="flex items-center gap-1"><ChevronLeft className="size-4" aria-hidden /><Link href={`/search?category=${c.id}`} className="hover:underline">{c.nameAr}</Link></li>)}
        </ol>
      </nav>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <div className="max-md:-mx-4">{l.photos.length ? <Gallery photos={l.photos} title={l.title} /> : <div className="h-52 overflow-hidden md:rounded-3xl"><ListingPhoto listing={l} /></div>}</div>
          <header>
            {l.status !== "active" && <p className="mb-2"><StatusTag status={l.status} /></p>}
            <h1 className="text-2xl md:text-3xl">{l.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-muted">
              <span className="flex items-center gap-1"><MapPin className="size-4" aria-hidden />{l.place}</span>
              <time dateTime={l.createdAt} suppressHydrationWarning>نُشر {timeAgo(l.createdAt)}</time>
              {l.views > 0 && <span className="flex items-center gap-1"><Eye className="size-4" aria-hidden />{formatNumber(l.views)} مشاهدة</span>}
              {l.favorites > 0 && <span className="flex items-center gap-1"><Heart className="size-4" aria-hidden />في مفضلة {formatNumber(l.favorites)}</span>}
            </p>
            <div className="mt-3 lg:hidden">{price}</div>
          </header>
          <section className="card p-5">
            <h2 className="mb-2 text-lg">المواصفات</h2>
            <dl className="grid gap-x-8 sm:grid-cols-2">{facts.map((f) => <div key={f.key} className="flex justify-between gap-4 border-b py-2.5"><dt className="text-muted">{f.label}</dt><dd className="text-end font-semibold">{f.value}</dd></div>)}</dl>
          </section>
          <section className="card p-5">
            <h2 className="mb-2 text-lg">الوصف</h2>
            <p className="break-words whitespace-pre-line">{l.description}</p>
          </section>
          <div className="flex flex-wrap gap-2">
            {!l.isOwner && <FavoriteButton id={l.id} initial={l.favorited} label />}
            <ShareButton title={l.title} />
            {!l.isOwner && <ReportButton id={l.id} />}
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-4 p-5">
            <div className="max-lg:hidden">{price}</div>
            {l.isOwner && <OwnerActions id={l.id} title={l.title} status={l.status} after="/account" />}
            {contactable && <div className="max-md:hidden"><ContactSeller id={l.id} title={l.title} hasPhone={l.hasPhone} /></div>}
            {l.status === "sold" && !l.isOwner && <p className="text-muted">هذا الإعلان لم يعد متاحًا. شاهد الإعلانات المشابهة أدناه.</p>}
            <Link href={`/user/${l.seller.id}`} className="flex items-center gap-3 border-t pt-4 first:border-0 first:pt-0">
              <Avatar name={l.seller.name} image={l.seller.image} className="size-12" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{l.seller.name}</span>
                <span className="block text-sm text-muted">{l.seller.rating !== null ? <><Stars value={l.seller.rating} className="text-sm" /> {l.seller.rating} ({l.seller.ratingCount})</> : countListings(l.seller.activeListings)}</span>
              </span>
              <ChevronLeft className="size-5 text-muted" aria-hidden />
            </Link>
          </div>
          {root?.id === "real-estate" && l.rawAttributes.deal !== "للإيجار" && !l.isOwner && (
            <div className="card space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-lg"><Scale className="size-5 text-brand" aria-hidden />قبل أن تدفع</h2>
              <p className="text-sm text-muted">افحص أوراق العقار بأسئلة قصيرة مبنية على القانون السوري، وقارن السعر بالمنطقة.</p>
              <div className="flex flex-wrap gap-2">
                <Link href={searchHref(presetFromListing(l), "/guide/check")} className="btn btn-soft flex-1">افحص الأوراق</Link>
                <Link href={searchHref({ type: valueTypeOf(l.categoryId, l.rawAttributes.use), place: l.placeIds.at(-1) }, "/guide/value")} className="btn btn-line flex-1">قارن السعر</Link>
              </div>
            </div>
          )}
          <div className="flex gap-3 rounded-2xl bg-warn-soft p-4 text-sm">
            <ShieldCheck className="size-6 shrink-0 text-warn" aria-hidden />
            <p>التقِ البائع في مكان عام، وعاين قبل الدفع، ولا تحوّل عربونًا مسبقًا. <Link href="/safety" className="link">نصائح الأمان</Link></p>
          </div>
        </aside>
      </div>
      {similar.length > 0 && <section className="mt-10"><SectionHead title="إعلانات مشابهة" href={`/search?category=${l.categoryId}`} /><Rail items={similar} /></section>}
      {contactable && <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"><ContactSeller id={l.id} title={l.title} hasPhone={l.hasPhone} /></div>}
    </div>
  );
}
