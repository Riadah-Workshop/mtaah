import Link from "next/link";
import { Camera, Eye, MapPin } from "lucide-react";
import { CONDITIONS, PRICE_TYPES } from "@shared/catalog";
import { formatNumber, formatPrice, timeAgo } from "@shared/format";
import type { ListingCard as Card } from "@shared/types";
import { FavoriteButton } from "./favorite-button";
import { StatusTag } from "./ui";

export function ListingPhoto({ listing, eager }: { listing: Pick<Card, "photo" | "title" | "categoryName">; eager?: boolean }) {
  if (listing.photo) {
    // الصور مصغّرة مسبقًا بصيغة webp عند الرفع، فلا حاجة لمحسّن صور آخر
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={listing.photo.thumb} alt={listing.title} loading={eager ? "eager" : "lazy"} decoding="async" className="size-full object-cover" />;
  }
  return (
    <span className="grid size-full place-items-center bg-soft">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="" className="size-16 opacity-20" />
    </span>
  );
}

export function ListingCard({ listing: l, rank, eager }: { listing: Card; rank?: number; eager?: boolean }) {
  const facts = l.highlights.length ? l.highlights : l.condition ? [CONDITIONS[l.condition]] : [];
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card">
      <div className="relative aspect-[4/3] overflow-hidden">
        <ListingPhoto listing={l} eager={eager} />
        {rank && <span className="absolute start-0 top-0 grid h-10 min-w-11 place-items-center rounded-ee-2xl bg-deep px-2 font-display text-lg font-semibold text-accent"><span className="sr-only">المرتبة </span>{rank}</span>}
        {l.photoCount > 1 && <span className="absolute bottom-2 start-2 flex items-center gap-1 rounded-full bg-black/65 px-2 text-xs font-semibold text-white"><Camera className="size-3.5" aria-hidden />{l.photoCount}</span>}
        {l.status !== "active" && <span className="absolute inset-0 grid place-items-center bg-surface/60"><StatusTag status={l.status} /></span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
        <p className="font-display text-lg leading-snug font-semibold text-brand">{formatPrice(l)}</p>
        {(l.priceType === "exchange" || l.priceType === "negotiable") && l.price !== null && <p className="text-sm font-semibold text-warn">{PRICE_TYPES[l.priceType]}</p>}
        <h3 className="line-clamp-2 font-sans text-base leading-normal font-semibold">
          <Link href={`/listing/${l.id}`} className="after:absolute after:inset-0">{l.title}</Link>
        </h3>
        {facts.length > 0 && <p className="truncate text-sm text-muted">{facts.join(" · ")}</p>}
        <p className="mt-auto flex items-center gap-1 pt-1 text-sm text-muted"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{l.place}</span></p>
        <p className="flex items-center justify-between gap-2 text-sm text-muted">
          <time dateTime={l.createdAt} suppressHydrationWarning>{timeAgo(l.createdAt)}</time>
          {l.views > 0 && <span className="flex items-center gap-1"><Eye className="size-3.5" aria-hidden /><span className="sr-only">المشاهدات </span>{formatNumber(l.views)}</span>}
        </p>
      </div>
      <div className="absolute end-2 top-2"><FavoriteButton id={l.id} initial={l.favorited} /></div>
    </article>
  );
}

export const GRID = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4";

export function Rail({ items, ranked }: { items: Card[]; ranked?: boolean }) {
  return (
    <ul className="rail" tabIndex={0} aria-label="قائمة إعلانات تُمرَّر أفقيًا">
      {items.map((l, i) => <li key={l.id} className="w-56 md:w-64"><ListingCard listing={l} rank={ranked ? i + 1 : undefined} /></li>)}
    </ul>
  );
}
