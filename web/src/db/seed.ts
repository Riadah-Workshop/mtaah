import { sql } from "drizzle-orm";
import { CATEGORY_SEED } from "@shared/catalog";
import { normalizeArabic } from "@shared/format";
import type { LocationType } from "@shared/types";
import { t, type Db } from ".";

export type LocationRow = { id: string; parentId: string | null; type: LocationType; nameAr: string; nameEn: string | null; lat: number | null; lng: number | null };

/** آمنة للتكرار: لا تمس اسم قسم أو ظهوره إن عدّله المدير من اللوحة */
export async function seedCategories(db: Db) {
  let sort = 0;
  for (const c of CATEGORY_SEED) {
    const noCondition = Boolean(c.noCondition);
    const rows = [
      { id: c.id, parentId: null, nameAr: c.nameAr, icon: c.icon, fields: c.fields ?? [], noCondition, sort: (sort += 100) },
      ...c.children.map((s, i) => ({ id: s.id, parentId: c.id, nameAr: s.nameAr, icon: null, fields: s.fields ?? c.fields ?? [], noCondition, sort: sort + i + 1 })),
    ];
    for (const row of rows) await db.insert(t.categories).values(row).onConflictDoUpdate({ target: t.categories.id, set: { fields: row.fields, icon: row.icon, noCondition: row.noCondition, sort: row.sort } });
  }
}

export async function seedLocations(db: Db, rows: LocationRow[]) {
  const children = new Map<string, number>();
  for (const r of rows) if (r.parentId) children.set(r.parentId, (children.get(r.parentId) ?? 0) + 1);
  for (const type of ["governorate", "city", "neighborhood", "village"]) {
    const level = rows.filter((r) => r.type === type).map((r) => ({ ...r, searchName: normalizeArabic(r.nameAr), childCount: children.get(r.id) ?? 0 }));
    for (let i = 0; i < level.length; i += 500)
      await db.insert(t.locations).values(level.slice(i, i + 500)).onConflictDoUpdate({
        target: t.locations.id,
        set: { parentId: sql`excluded.parent_id`, type: sql`excluded.type`, nameAr: sql`excluded.name_ar`, nameEn: sql`excluded.name_en`, searchName: sql`excluded.search_name`, lat: sql`excluded.lat`, lng: sql`excluded.lng`, childCount: sql`excluded.child_count` },
      });
  }
}
