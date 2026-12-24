import Link from "next/link";
import { DeleteSearch } from "@/components/account-forms";
import { Empty } from "@/components/ui";
import { searchHref } from "@/lib/query";
import { requireUser } from "@/server/session";
import { listSavedSearches } from "@/server/users";

export default async function SearchesPage() {
  const items = await listSavedSearches((await requireUser("/account/searches")).id);
  return (
    <>
      <h1 className="mb-4 text-2xl">تنبيهات البحث</h1>
      {!items.length && <Empty title="لا توجد تنبيهات" text="ابحث عما تريده ثم اضغط «نبّهني بالجديد»، وسيصلك إشعار عند نشر إعلان مطابق." href="/search" action="ابدأ البحث" />}
      <ul className="space-y-2">{items.map((s) => <li key={s.id} className="card flex items-center gap-3 px-4 py-2"><Link href={searchHref(s.query)} className="link min-w-0 flex-1 truncate py-2">{s.name}</Link><DeleteSearch id={s.id} /></li>)}</ul>
    </>
  );
}
