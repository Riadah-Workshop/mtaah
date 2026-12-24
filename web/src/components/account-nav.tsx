"use client";
import { Ban, Bell, Heart, LayoutList, LogOut, Search, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/client";

const LINKS = [
  { href: "/account", label: "إعلاناتي", Icon: LayoutList },
  { href: "/account/favorites", label: "المفضلة", Icon: Heart },
  { href: "/account/searches", label: "تنبيهات البحث", Icon: Search },
  { href: "/account/notifications", label: "الإشعارات", Icon: Bell },
  { href: "/account/blocked", label: "المحظورون", Icon: Ban },
  { href: "/account/settings", label: "الإعدادات", Icon: Settings },
];
export function AccountNav({ unread }: { unread: number }) {
  const path = usePathname();
  const item = "flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold whitespace-nowrap";
  return (
    <nav aria-label="حسابي">
      <ul className="rail md:mx-0 md:flex-col md:gap-1 md:p-0">
        {LINKS.map(({ href, label, Icon }) => {
          const on = path === href;
          return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={`${item} ${on ? "bg-fill text-white" : "bg-soft md:bg-transparent md:hover:bg-soft"}`}><Icon className="size-5" aria-hidden />{label}{href.endsWith("notifications") && unread > 0 && !on && <span className="rounded-full bg-bad px-2 text-xs font-bold text-surface">{unread}</span>}</Link></li>;
        })}
        <li><button type="button" onClick={async () => { await authClient.signOut(); window.location.assign("/"); }} className={`${item} w-full text-bad`}><LogOut className="size-5 -scale-x-100" aria-hidden />خروج</button></li>
      </ul>
    </nav>
  );
}
