import { AddCategory, CategoryRow } from "@/components/admin-actions";
import { adminCategories } from "@/server/admin";
import { requireAdmin } from "@/server/require-admin";

export const metadata = { title: "الأقسام" };

export default async function CategoriesPage() {
  await requireAdmin();
  const all = await adminCategories();
  return (
    <>
      <h1 className="text-2xl">الأقسام</h1>
      <p className="mb-4 text-muted">يظهر التغيير في الموقع والتطبيق خلال دقيقة. إخفاء القسم لا يحذف إعلاناته.</p>
      <div className="space-y-3">
        {all.filter((c) => !c.parentId).map((root) => (
          <details key={root.id} className="card px-4 py-3">
            <summary className="py-1 font-display font-semibold">{root.nameAr}{!root.active && " (مخفي)"} <span className="text-sm font-normal text-muted">{root.listings} إعلان</span></summary>
            <CategoryRow key={`${root.nameAr}${root.active}`} id={root.id} name={root.nameAr} active={root.active} listings={root.listings} root />
            {all.filter((c) => c.parentId === root.id).map((c) => <CategoryRow key={`${c.id}${c.nameAr}${c.active}`} id={c.id} name={c.nameAr} active={c.active} listings={c.listings} root={false} />)}
            <AddCategory parentId={root.id} />
          </details>
        ))}
      </div>
    </>
  );
}
