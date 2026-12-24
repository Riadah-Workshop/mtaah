"use client";
import { House, MessageCircle, Moon, Plus, Search, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Badge = ({ n }: { n: number }) => (n > 0 ? <span className="absolute -end-1.5 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-bad px-1 text-xs font-bold text-surface">{n > 99 ? "99+" : n}<span className="sr-only"> غير مقروء</span></span> : null);

const TABS = [
  { href: "/", label: "الرئيسية", Icon: House },
  { href: "/search", label: "البحث", Icon: Search },
  { href: "/post", label: "أضف إعلانك", Icon: Plus },
  { href: "/messages", label: "الرسائل", Icon: MessageCircle },
  { href: "/account", label: "حسابي", Icon: UserRound },
];

export function BottomNav({ messages, notes }: { messages: number; notes: number }) {
  const path = usePathname();
  // في المحادثة وصفحة الإعلان شريط سفلي خاص بهما
  if (/^\/messages\/.|^\/listing\//.test(path)) return null;
  return (
    <nav aria-label="التنقل" className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, Icon }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${on || href === "/post" ? "text-brand" : "text-muted"}`}>
                <span className={`relative ${href === "/post" ? "grid h-8 w-12 place-items-center rounded-full bg-fill text-white" : ""}`}>
                  <Icon className="size-6" aria-hidden />
                  {href === "/messages" && <Badge n={messages} />}
                  {href === "/account" && <Badge n={notes} />}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const dark = getComputedStyle(root).colorScheme === "dark";
    root.dataset.theme = dark ? "light" : "dark";
    document.cookie = `theme=${root.dataset.theme}; path=/; max-age=31536000; samesite=lax`;
  }
  return (
    <button type="button" onClick={toggle} aria-label="تبديل الوضع الفاتح والداكن" className="grid size-11 place-items-center rounded-full hover:bg-soft">
      <Moon className="logo-light size-5" aria-hidden /><Sun className="logo-dark size-5" aria-hidden />
    </button>
  );
}
