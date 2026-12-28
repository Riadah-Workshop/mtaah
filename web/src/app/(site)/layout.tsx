import { Bell, Heart, MessageCircle, Plus, Shield } from "lucide-react";
import Link from "next/link";
import { Badge, BottomNav, ThemeToggle } from "@/components/nav";
import { Avatar, Logo } from "@/components/ui";
import { PAGES } from "@/lib/pages";
import { currentUser } from "@/server/session";
import { me } from "@/server/users";

const icon = "relative grid size-11 place-items-center rounded-full hover:bg-soft";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const mine = user && (await me(user));
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-xl focus:bg-surface focus:p-3">تجاوز إلى المحتوى</a>
      <header className="sticky top-0 z-30 border-b bg-surface">
        <div className="wrap flex h-16 items-center gap-1">
          <Link href="/" className="me-4 py-2" aria-label="متاح، الصفحة الرئيسية"><Logo /></Link>
          <nav aria-label="روابط رئيسية" className="hidden flex-1 gap-1 font-semibold md:flex">
            <Link href="/search" className="rounded-xl px-3 py-2 hover:bg-soft">تصفّح الإعلانات</Link>
            <Link href="/trending" className="rounded-xl px-3 py-2 hover:bg-soft">الأكثر مشاهدة</Link>
            <Link href="/guide" className="rounded-xl px-3 py-2 hover:bg-soft">المرشد العقاري</Link>
          </nav>
          <span className="flex-1 md:hidden" />
          <ThemeToggle />
          {user?.role === "admin" && <Link href="/admin" aria-label="لوحة الإدارة" className={icon}><Shield className="size-5" /></Link>}
          {mine && (
            <>
              <Link href="/account/notifications" aria-label="الإشعارات" className={icon}><span className="relative"><Bell className="size-5" /><Badge n={mine.unreadNotifications} /></span></Link>
              <Link href="/account/favorites" aria-label="المفضلة" className={`${icon} max-md:hidden`}><Heart className="size-5" /></Link>
              <Link href="/messages" aria-label="الرسائل" className={`${icon} max-md:hidden`}><span className="relative"><MessageCircle className="size-5" /><Badge n={mine.unreadMessages} /></span></Link>
            </>
          )}
          {mine ? <Link href="/account" aria-label="حسابي" className="mx-1 max-md:hidden"><Avatar name={mine.name} image={mine.image} /></Link> : <Link href="/login" className="btn btn-soft">دخول</Link>}
          <Link href="/post" className="btn btn-fill ms-1 max-md:hidden"><Plus className="size-5" aria-hidden />أضف إعلانك</Link>
        </div>
      </header>
      <main id="main" className="flex-1 pb-12">{children}</main>
      <footer className="on-deep bg-deep text-white max-md:pb-24">
        <div className="wrap flex flex-col gap-8 py-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Logo white className="h-12" />
            <p className="mt-3">سوق سوريا المجاني. البائع والمشتري يتفقان مباشرة، ومتاح ليس طرفًا في أي صفقة ولا يأخذ عمولة.</p>
          </div>
          <nav aria-label="روابط الموقع">
            <ul className="grid grid-cols-2 gap-x-10 md:grid-cols-3">
              <li><Link href="/guide" className="inline-block py-2 hover:underline">المرشد العقاري</Link></li>
              {PAGES.map((p) => <li key={p.slug}><Link href={`/${p.slug}`} className="inline-block py-2 hover:underline">{p.title}</Link></li>)}
              <li><Link href="/contact" className="inline-block py-2 hover:underline">اتصل بنا</Link></li>
            </ul>
          </nav>
        </div>
      </footer>
      <BottomNav messages={mine?.unreadMessages ?? 0} notes={mine?.unreadNotifications ?? 0} />
    </div>
  );
}
