import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { GRID, ListingCard } from "@/components/listing-card";
import { LoadMore } from "@/components/load-more";
import { Avatar, Empty, Stars } from "@/components/ui";
import { BlockButton, ReviewButton } from "@/components/user-actions";
import { countListings, timeAgo } from "@shared/format";
import { ApiError } from "@/server/errors";
import { searchListings } from "@/server/listings";
import { parseSearch } from "@/server/search";
import { currentUser } from "@/server/session";
import { blockedUsers, canReview, getSeller, listReviews } from "@/server/users";

const load = cache(async (id: string) => {
  try {
    return await getSeller(id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
});

export async function generateMetadata({ params }: PageProps<"/user/[id]">): Promise<Metadata> {
  const s = await load((await params).id);
  return { title: `إعلانات ${s.name}`, description: `تصفّح إعلانات ${s.name} وتقييماته على متاح.`, alternates: { canonical: `/user/${s.id}` } };
}

export default async function UserPage({ params }: PageProps<"/user/[id]">) {
  const s = await load((await params).id);
  const user = await currentUser();
  const other = user && user.id !== s.id;
  const [page, reviews, reviewable, blocked] = await Promise.all([
    searchListings(parseSearch({ seller: s.id }), user?.id ?? null), listReviews(s.id), other ? canReview(user.id, s.id) : false,
    other ? blockedUsers(user.id).then((b) => b.some((x) => x.id === s.id)) : false,
  ]);
  return (
    <div className="wrap pt-6 md:pt-10">
      <header className="card mb-6 flex flex-wrap items-center gap-4 p-5 md:p-7">
        <Avatar name={s.name} image={s.image} className="size-18 text-3xl" />
        <div className="min-w-48 flex-1">
          <h1 className="text-2xl break-words">{s.name}</h1>
          <p className="text-muted" suppressHydrationWarning>في متاح {timeAgo(s.joinedAt)} · {countListings(s.activeListings)}</p>
          {s.rating !== null && <p className="mt-1 flex items-center gap-2"><Stars value={s.rating} /><strong>{s.rating}</strong><span className="text-muted">من {s.ratingCount} تقييم</span></p>}
        </div>
        {other && <div className="flex flex-wrap gap-2">{reviewable && <ReviewButton sellerId={s.id} />}<BlockButton id={s.id} blocked={blocked} /></div>}
      </header>
      {page.items.length
        ? <div className={GRID}>{page.items.map((l) => <ListingCard key={l.id} listing={l} />)}<LoadMore query={{ seller: s.id }} cursor={page.nextCursor} /></div>
        : <Empty title={blocked ? "حظرت هذا المستخدم" : "لا إعلانات متاحة الآن"} text={blocked ? "ارفع الحظر لترى إعلاناته من جديد." : "ليس لدى هذا البائع إعلانات منشورة حاليًا."} href="/search" action="تصفّح الإعلانات" />}
      {reviews.length > 0 && (
        <section className="mt-10 max-w-3xl">
          <h2 className="mb-3 text-xl">التقييمات</h2>
          <ul className="space-y-3">{reviews.map((r) => (
            <li key={r.id} className="card p-4">
              <p className="flex flex-wrap items-center justify-between gap-2"><strong>{r.author}</strong><Stars value={r.rating} className="text-base" /></p>
              {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
              <p className="mt-1 text-sm text-muted" suppressHydrationWarning>{timeAgo(r.createdAt)}</p>
            </li>
          ))}</ul>
        </section>
      )}
    </div>
  );
}
