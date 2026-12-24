import { and, asc, count, eq, isNull, like, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { normalizeArabic } from "@shared/format";
import type { Category, Place } from "@shared/types";
import { badRequest, notFound } from "./errors";

const TTL = 60_000;
let cached: { at: number; items: Category[] } | null = null;
export const clearCatalogCache = () => { cached = null; };

export async function getCategories(): Promise<Category[]> {
  if (cached && Date.now() - cached.at < TTL) return cached.items;
  const items = await db
    .select({ id: t.categories.id, parentId: t.categories.parentId, nameAr: t.categories.nameAr, icon: t.categories.icon, fields: t.categories.fields, noCondition: t.categories.noCondition })
    .from(t.categories).where(eq(t.categories.active, true)).orderBy(asc(t.categories.sort));
  cached = { at: Date.now(), items };
  return items;
}

export async function resolveCategory(id: string) {
  const all = await getCategories();
  const category = all.find((c) => c.id === id);
  if (!category) throw badRequest("القسم المختار غير موجود");
  const root = category.parentId ? all.find((c) => c.id === category.parentId) : category;
  if (!root) throw badRequest("القسم المختار غير متاح");
  return { category, root, hasChildren: all.some((c) => c.parentId === id) };
}

const placeColumns = { id: t.locations.id, parentId: t.locations.parentId, type: t.locations.type, nameAr: t.locations.nameAr, childCount: t.locations.childCount };

export async function listPlaces(parentId: string | null, q: string): Promise<Place[]> {
  const needle = normalizeArabic(q);
  return db.select(placeColumns).from(t.locations)
    .where(and(parentId ? eq(t.locations.parentId, parentId) : isNull(t.locations.parentId), needle ? like(t.locations.searchName, `%${needle}%`) : undefined))
    .orderBy(...(parentId ? [asc(t.locations.nameAr)] : [sql`${t.locations.id} <> 'damascus'`, sql`${t.locations.id} <> 'rif-dimashq'`, sql`${t.locations.id} <> 'aleppo'`, asc(t.locations.nameAr)]))
    .limit(600);
}

/** بحث في كل المناطق مع مسار كل نتيجة، مثل: المزة، دمشق */
export async function searchPlaces(q: string): Promise<(Place & { path: string })[]> {
  const needle = normalizeArabic(q);
  if (needle.length < 2) return [];
  const rows = await db.select(placeColumns).from(t.locations).where(like(t.locations.searchName, `%${needle}%`))
    .orderBy(sql`${t.locations.searchName} not like ${needle + "%"}`, sql`array_position(array['governorate','city','neighborhood','village'], ${t.locations.type})`, sql`length(${t.locations.nameAr})`).limit(20);
  return Promise.all(rows.map(async (r) => ({ ...r, path: (await placeChain(r.id)).slice(0, -1).reverse().map((p) => p.nameAr).join("، ") })));
}

/** من المحافظة نزولًا إلى المكان نفسه */
export async function placeChain(id: string): Promise<Place[]> {
  const chain: Place[] = [];
  let next: string | null = id;
  while (next && chain.length < 4) {
    const [row]: Place[] = await db.select(placeColumns).from(t.locations).where(eq(t.locations.id, next));
    if (!row) break;
    chain.unshift(row);
    next = row.parentId;
  }
  return chain;
}

export async function resolvePlace(id: string) {
  const chain = await placeChain(id);
  if (!chain.length) throw notFound("المنطقة المختارة غير موجودة");
  const [governorate, city, area] = chain;
  const names = [...new Set(chain.map((p) => p.nameAr))];
  return { governorateId: governorate.id, cityId: city?.id ?? null, areaId: area?.id ?? null, placeName: names.slice(-2).reverse().join("، "), names };
}

export const countGovernorates = async () => (await db.select({ n: count() }).from(t.locations).where(isNull(t.locations.parentId)))[0].n;
