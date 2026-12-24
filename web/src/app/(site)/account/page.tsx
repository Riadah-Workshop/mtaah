import Link from "next/link";
import { Eye, Heart } from "lucide-react";
import { ListingPhoto } from "@/components/listing-card";
import { OwnerActions } from "@/components/owner-actions";
import { Empty, StatusTag } from "@/components/ui";
import { formatNumber, formatPrice, timeAgo } from "@shared/format";
import { myListings } from "@/server/listings";
import { requireUser } from "@/server/session";

export default async function MyListingsPage() {
  const items = await myListings((await requireUser("/account")).id);
  return (
    <>
      <h1 className="mb-4 text-2xl">إعلاناتي</h1>
      {!items.length && <Empty title="ليس لديك إعلانات" text="لديك شيء لا تستخدمه؟ اجعله متاحًا لغيرك في أقل من دقيقتين." href="/post" action="أضف إعلانك" />}
      <ul className="space-y-3">
        {items.map((l) => (
          <li key={l.id} className="card p-4">
            <div className="flex gap-4">
              <Link href={`/listing/${l.id}`} className="size-24 shrink-0 overflow-hidden rounded-2xl sm:size-28"><ListingPhoto listing={l} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-display font-semibold text-brand">{formatPrice(l)}</p><StatusTag status={l.status} /></div>
                <h2 className="font-sans text-base font-semibold break-words"><Link href={`/listing/${l.id}`} className="hover:underline">{l.title}</Link></h2>
                <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                  <span className="flex items-center gap-1"><Eye className="size-4" aria-hidden />{formatNumber(l.views)} مشاهدة</span>
                  <span className="flex items-center gap-1"><Heart className="size-4" aria-hidden />{formatNumber(l.favorites)} في المفضلة</span>
                  <span>{timeAgo(l.createdAt)}</span>
                </p>
              </div>
            </div>
            {l.moderationNote && <p className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-sm">ملاحظة الإدارة: {l.moderationNote}</p>}
            <div className="mt-3"><OwnerActions id={l.id} title={l.title} status={l.status} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
