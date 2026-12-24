import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { ThemeToggle } from "@/components/nav";
import { Logo } from "@/components/ui";
import { requireAdmin } from "@/server/require-admin";

export const metadata: Metadata = { title: { default: "لوحة إدارة متاح", template: "%s | إدارة متاح" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // كل صفحة ومسار API يتحقق من الصلاحية أيضًا، فلا يُعتمد على التخطيط وحده
  await requireAdmin();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <header className="border-b bg-surface lg:sticky lg:top-0 lg:h-dvh lg:border-e lg:border-b-0">
        <div className="flex items-center justify-between px-4 py-3 lg:py-5"><Link href="/" aria-label="العودة إلى موقع متاح"><Logo className="h-9" /></Link><ThemeToggle /></div>
        <AdminNav />
      </header>
      <main className="min-w-0 p-4 pb-16 md:p-8">{children}</main>
    </div>
  );
}
