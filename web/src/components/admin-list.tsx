import Link from "next/link";
import { searchHref } from "@/lib/query";

export function AdminSearch({ query, placeholder }: { query: Record<string, string>; placeholder: string }) {
  return (
    <form className="mb-4 flex gap-2">
      {query.status && <input type="hidden" name="status" value={query.status} />}
      <input name="q" type="search" aria-label={placeholder} placeholder={placeholder} defaultValue={query.q} className="input max-w-md" />
      <button className="btn btn-fill">بحث</button>
    </form>
  );
}

export function Pager({ path, query, page, total, size }: { path: string; query: Record<string, string>; page: number; total: number; size: number }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages < 2) return null;
  const to = (n: number) => searchHref({ ...query, page: String(n + 1) }, path);
  return (
    <nav aria-label="الصفحات" className="mt-5 flex items-center justify-center gap-3">
      {page > 0 && <Link href={to(page - 1)} className="btn btn-line">السابق</Link>}
      <span>صفحة {page + 1} من {pages}</span>
      {page + 1 < pages && <Link href={to(page + 1)} className="btn btn-line">التالي</Link>}
    </nav>
  );
}
