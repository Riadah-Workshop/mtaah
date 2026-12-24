import Link from "next/link";
import { MarkRead } from "@/components/account-forms";
import { Empty } from "@/components/ui";
import { timeAgo } from "@shared/format";
import { listNotifications } from "@/server/notify";
import { requireUser } from "@/server/session";

export default async function NotificationsPage() {
  const items = await listNotifications((await requireUser("/account/notifications")).id);
  return (
    <>
      <h1 className="mb-4 text-2xl">الإشعارات</h1>
      {items.some((n) => !n.read) && <MarkRead />}
      {!items.length && <Empty title="لا إشعارات بعد" text="ستصلك هنا تنبيهات البحث وانخفاض الأسعار وقرارات الإدارة على إعلاناتك." />}
      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n.id}><Link href={n.link} className={`card block px-4 py-3 hover:shadow-card ${n.read ? "" : "border-s-4 border-s-brand"}`}><span className="flex flex-wrap justify-between gap-x-4"><strong>{n.title}{!n.read && <span className="sr-only"> (جديد)</span>}</strong><span className="text-sm text-muted">{timeAgo(n.createdAt)}</span></span><span className="block text-muted">{n.body}</span></Link></li>
        ))}
      </ul>
    </>
  );
}
