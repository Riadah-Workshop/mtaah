import { AccountNav } from "@/components/account-nav";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/server/session";
import { me } from "@/server/users";

export const metadata = { title: "حسابي", robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const mine = await me(await requireUser("/account"));
  return (
    <div className="wrap grid gap-6 pt-6 md:grid-cols-[15rem_1fr] md:pt-10">
      <aside className="min-w-0">
        <div className="mb-3 flex items-center gap-3">
          <Avatar name={mine.name} image={mine.image} className="size-14 text-2xl" />
          <div className="min-w-0"><p className="truncate font-display text-lg font-semibold">{mine.name}</p><p dir="ltr" className="truncate text-end text-sm text-muted">{mine.email}</p></div>
        </div>
        <AccountNav unread={mine.unreadNotifications} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
