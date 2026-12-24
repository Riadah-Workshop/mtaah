import { AdminAction } from "@/components/admin-actions";
import { Empty } from "@/components/ui";
import { timeAgo } from "@shared/format";
import { contactInbox } from "@/server/admin";
import { requireAdmin } from "@/server/require-admin";

export const metadata = { title: "رسائل التواصل" };

export default async function ContactInboxPage() {
  await requireAdmin();
  const items = await contactInbox();
  return (
    <>
      <h1 className="mb-4 text-2xl">رسائل التواصل</h1>
      {!items.length && <Empty title="لا رسائل" text="تصل هنا رسائل صفحة «اتصل بنا»." />}
      <ul className="space-y-3">
        {items.map((m) => (
          <li key={m.id} className="card p-4">
            <p className="flex flex-wrap items-baseline justify-between gap-2"><strong>{m.name}</strong><span className="text-sm text-muted">{timeAgo(m.createdAt.toISOString())}</span></p>
            <p className="mt-1 break-words whitespace-pre-line">{m.body}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2"><a href={`mailto:${m.email}?subject=${encodeURIComponent("رد من فريق متاح")}`} className="btn btn-soft px-3 text-sm">رد على <bdi>{m.email}</bdi></a><AdminAction path={`contact/${m.id}`} method="DELETE" label="تم الرد" done="أُغلقت الرسالة" /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
