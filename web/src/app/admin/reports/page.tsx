import Link from "next/link";
import { AdminAction } from "@/components/admin-actions";
import { Empty, StatusTag } from "@/components/ui";
import { REPORT_REASONS } from "@shared/catalog";
import { timeAgo } from "@shared/format";
import { openReports } from "@/server/admin";
import { requireAdmin } from "@/server/require-admin";

export const metadata = { title: "البلاغات" };

export default async function ReportsPage() {
  await requireAdmin();
  const items = await openReports();
  return (
    <>
      <h1 className="mb-4 text-2xl">البلاغات المفتوحة</h1>
      {!items.length && <Empty title="لا بلاغات مفتوحة" text="راجعت كل البلاغات. ستظهر البلاغات الجديدة هنا." />}
      <ul className="space-y-3">
        {items.map(({ r, title, status, owner, reporter }) => (
          <li key={r.id} className="card p-4">
            <p className="flex flex-wrap items-center gap-2"><strong className="text-bad">{REPORT_REASONS[r.reason]}</strong>{status && <StatusTag status={status} />}<span className="text-sm text-muted">{timeAgo(r.createdAt.toISOString())}، من {reporter}</span></p>
            {r.listingId && <h2 className="mt-1 font-sans text-base font-semibold"><Link href={`/listing/${r.listingId}`} className="link">{title}</Link></h2>}
            <p className="text-sm text-muted">صاحب الإعلان: <Link href={`/user/${r.reportedUserId}`} className="link">{owner}</Link></p>
            {r.details && <p className="mt-2 rounded-xl bg-soft px-3 py-2 break-words">{r.details}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <AdminAction path={`reports/${r.id}`} method="DELETE" label="لا مخالفة" done="أُغلق البلاغ" />
              {r.listingId && <AdminAction path={`listings/${r.listingId}`} body={{ action: "reject" }} label="رفض الإعلان" done="رُفض الإعلان وأُغلقت بلاغاته" kind="btn-bad" ask={{ title: "سبب الرفض", text: "يصل هذا السبب إلى صاحب الإعلان.", field: "note" }} />}
              <AdminAction path={`users/${r.reportedUserId}`} body={{ banned: true }} label="إيقاف العضو" done="أُوقف العضو وأُخفيت إعلاناته" kind="btn-bad" ask={{ title: `إيقاف ${owner}`, text: "يُخرج من حسابه وتُخفى إعلاناته كلها.", field: "reason", placeholder: "سبب الإيقاف" }} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
