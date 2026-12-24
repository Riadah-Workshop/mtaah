import { timeAgo } from "@shared/format";
import { recentAudit } from "@/server/admin";
import { requireAdmin } from "@/server/require-admin";

export const metadata = { title: "سجل الإدارة" };

export default async function LogPage() {
  await requireAdmin();
  const items = await recentAudit();
  return (
    <>
      <h1 className="text-2xl">سجل الإدارة</h1>
      <p className="mb-4 text-muted">آخر 100 إجراء. يبقى السجل حتى لو حُذف الإعلان.</p>
      {!items.length && <p className="card p-5 text-muted">لا إجراءات بعد</p>}
      <ul className="space-y-2">{items.map(({ l, admin }) => <li key={l.id} className="card px-4 py-3"><p className="flex flex-wrap justify-between gap-2"><strong>{l.action}: {l.target}</strong><span className="text-sm text-muted">{admin ?? "حساب محذوف"}، {timeAgo(l.createdAt.toISOString())}</span></p>{l.details && <p className="text-muted">{l.details}</p>}</li>)}</ul>
    </>
  );
}
