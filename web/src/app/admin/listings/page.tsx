import Link from "next/link";
import { AdminAction } from "@/components/admin-actions";
import { AdminSearch, Pager } from "@/components/admin-list";
import { ListingPhoto } from "@/components/listing-card";
import { StatusTag } from "@/components/ui";
import { flat, searchHref } from "@/lib/query";
import { LISTING_STATUS } from "@shared/catalog";
import { countListings, formatPrice, timeAgo } from "@shared/format";
import { ADMIN_PAGE, adminListings } from "@/server/admin";
import { pageNumber, requireAdmin } from "@/server/require-admin";

export const metadata = { title: "الإعلانات" };

export default async function AdminListingsPage({ searchParams }: PageProps<"/admin/listings">) {
  await requireAdmin();
  const query = flat(await searchParams);
  const page = pageNumber(query.page);
  const { items, total } = await adminListings({ ...query, page });
  return (
    <>
      <h1 className="mb-4 text-2xl">الإعلانات</h1>
      <AdminSearch query={query} placeholder="كلمة من الإعلان أو رقمه" />
      <nav aria-label="الحالة" className="rail">
        <Link href={searchHref({ q: query.q }, "/admin/listings")} className="chip" aria-current={query.status ? undefined : "page"}>الكل</Link>
        {Object.entries(LISTING_STATUS).map(([k, l]) => <Link key={k} href={searchHref({ q: query.q, status: k }, "/admin/listings")} className="chip" aria-current={query.status === k ? "page" : undefined}>{l}</Link>)}
      </nav>
      <p className="mb-3 text-muted">{countListings(total)}</p>
      <ul className="space-y-3">
        {items.map((l) => (
          <li key={l.id} className="card flex flex-wrap items-center gap-4 p-4">
            <Link href={`/listing/${l.id}`} className="size-20 shrink-0 overflow-hidden rounded-xl"><ListingPhoto listing={l} /></Link>
            <div className="min-w-56 flex-1">
              <p className="flex flex-wrap items-center gap-2"><StatusTag status={l.status} /><span className="text-sm text-muted">#{l.id} · {timeAgo(l.createdAt)}</span></p>
              <h2 className="font-sans text-base font-semibold"><Link href={`/listing/${l.id}`} className="hover:underline">{l.title}</Link></h2>
              <p className="text-sm text-muted">{formatPrice(l)} · {l.categoryName} · {l.place}{l.owner && <> · <Link href={`/user/${l.owner.id}`} className="link">{l.owner.name}</Link></>}</p>
              {l.moderationNote && <p className="text-sm text-warn">{l.moderationNote}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {(l.status === "pending" || l.status === "rejected") && <AdminAction path={`listings/${l.id}`} body={{ action: "approve" }} label="قبول" done="الإعلان متاح الآن" kind="btn-soft" />}
              {l.status === "active" && <AdminAction path={`listings/${l.id}`} body={{ action: "hold" }} label="إيقاف مؤقت" done="أُوقف الإعلان" />}
              {l.status !== "rejected" && <AdminAction path={`listings/${l.id}`} body={{ action: "reject" }} label="رفض" done="رُفض الإعلان وأُبلغ صاحبه" kind="btn-bad" ask={{ title: "سبب الرفض", text: "يصل هذا السبب إلى صاحب الإعلان.", field: "note", placeholder: "مثال: السلعة ضمن قائمة الممنوعات" }} />}
            </div>
          </li>
        ))}
      </ul>
      <Pager path="/admin/listings" query={query} page={page} total={total} size={ADMIN_PAGE} />
    </>
  );
}
