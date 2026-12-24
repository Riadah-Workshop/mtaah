import Link from "next/link";
import { AdminAction } from "@/components/admin-actions";
import { AdminSearch, Pager } from "@/components/admin-list";
import { flat } from "@/lib/query";
import { timeAgo } from "@shared/format";
import { ADMIN_PAGE, adminUsers } from "@/server/admin";
import { pageNumber, requireAdmin } from "@/server/require-admin";

export const metadata = { title: "الأعضاء" };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin();
  const query = flat(await searchParams);
  const page = pageNumber(query.page);
  const { items, total } = await adminUsers({ q: query.q, page });
  return (
    <>
      <h1 className="mb-4 text-2xl">الأعضاء ({total})</h1>
      <AdminSearch query={query} placeholder="الاسم أو البريد أو الجوال" />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[44rem] text-start">
          <thead><tr className="border-b text-sm text-muted">{["العضو", "البريد", "إعلاناته", "انضم", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="px-4 py-2"><Link href={`/user/${u.id}`} className="link">{u.name}</Link>{u.role === "admin" && <span className="tag ms-2 bg-soft text-brand">مدير</span>}{u.banned && <span className="tag ms-2 bg-bad-soft text-bad" title={u.banReason ?? undefined}>موقوف</span>}</td>
                <td className="px-4 py-2 text-sm"><bdi>{u.email}</bdi></td>
                <td className="px-4 py-2">{u.listings}</td>
                <td className="px-4 py-2 text-sm text-muted">{timeAgo(u.createdAt.toISOString())}</td>
                <td className="px-4 py-2 text-end">{u.role !== "admin" && (u.banned
                  ? <AdminAction path={`users/${u.id}`} body={{ banned: false }} label="رفع الإيقاف" done="رُفع الإيقاف" />
                  : <AdminAction path={`users/${u.id}`} body={{ banned: true }} label="إيقاف" done="أُوقف العضو وأُخفيت إعلاناته" kind="btn-bad" ask={{ title: `إيقاف ${u.name}`, text: "يُخرج من حسابه وتُخفى إعلاناته كلها.", field: "reason", placeholder: "سبب الإيقاف" }} />)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager path="/admin/users" query={query} page={page} total={total} size={ADMIN_PAGE} />
    </>
  );
}
