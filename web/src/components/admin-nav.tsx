"use client";
import { ClipboardList, Flag, LayoutDashboard, LayoutGrid, Megaphone, MessagesSquare, ScrollText, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "نظرة عامة", Icon: LayoutDashboard },
  { href: "/admin/listings", label: "الإعلانات", Icon: ClipboardList },
  { href: "/admin/reports", label: "البلاغات", Icon: Flag },
  { href: "/admin/users", label: "الأعضاء", Icon: Users },
  { href: "/admin/categories", label: "الأقسام", Icon: LayoutGrid },
  { href: "/admin/contact", label: "رسائل التواصل", Icon: MessagesSquare },
  { href: "/admin/broadcast", label: "إشعار للجميع", Icon: Megaphone },
  { href: "/admin/log", label: "سجل الإدارة", Icon: ScrollText },
];
export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="لوحة الإدارة" className="px-4">
      <ul className="rail lg:mx-0 lg:flex-col lg:gap-1 lg:p-0">
        {LINKS.map(({ href, label, Icon }) => <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold whitespace-nowrap ${path === href ? "bg-fill text-white" : "hover:bg-soft"}`}><Icon className="size-5" aria-hidden />{label}</Link></li>)}
      </ul>
    </nav>
  );
}
