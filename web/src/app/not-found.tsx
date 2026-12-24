import Link from "next/link";
import { Logo } from "@/components/ui";

export const metadata = { title: "غير متاح" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <Link href="/" className="inline-block"><Logo className="h-14" /></Link>
        <h1 className="mt-6 text-3xl">هذه الصفحة غير متاحة</h1>
        <p className="mt-2 text-muted">قد يكون الإعلان بيع أو حُذف، أو أن الرابط غير مكتمل.</p>
        <div className="mt-6 flex justify-center gap-2"><Link href="/search" className="btn btn-fill">تصفّح الإعلانات</Link><Link href="/" className="btn btn-line">الرئيسية</Link></div>
      </div>
    </main>
  );
}
