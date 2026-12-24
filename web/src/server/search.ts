import { and, desc, eq, exists, gte, inArray, isNotNull, like, lte, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db, t } from "@/db";
import { CONDITIONS, CURRENCIES, PRICE_TYPES, SORTS, type Condition, type Currency, type PriceType, type Sort } from "@shared/catalog";
import { normalizeArabic } from "@shared/format";
import { badRequest } from "./errors";

const pick = <T extends object>(map: T, v: string | undefined) => (v && Object.hasOwn(map, v) ? (v as keyof T) : undefined);
const num = (v: string | undefined) => { const n = Number(normalizeArabic(v ?? "").replace(/\s/g, "")); return v && Number.isFinite(n) && n >= 0 ? n : undefined; };

export type SearchQuery = {
  q?: string; category?: string; place?: string; min?: number; max?: number; currency?: Currency;
  condition?: Condition; priceType?: PriceType; photos?: boolean; seller?: string; sort: Sort;
  attrs: { key: string; op: "eq" | "min" | "max"; value: string }[];
};

/** معاملات البحث نفسها في الرابط وواجهة API وعمليات البحث المحفوظة */
export function parseSearch(p: Record<string, string | string[] | undefined>): SearchQuery {
  const one = (k: string) => { const v = p[k]; const s = (Array.isArray(v) ? v[0] : v)?.trim(); return s ? s.slice(0, 120) : undefined; };
  const attrs: SearchQuery["attrs"] = [];
  for (const key of Object.keys(p)) {
    const m = /^f\.([a-z]+)(?:\.(min|max))?$/.exec(key);
    const value = one(key);
    if (m && value && attrs.length < 12) attrs.push({ key: m[1], op: (m[2] as "min" | "max") ?? "eq", value });
  }
  return {
    q: one("q"), category: one("category"), place: one("place"), min: num(one("min")), max: num(one("max")),
    currency: pick(CURRENCIES, one("currency")), condition: pick(CONDITIONS, one("condition")), priceType: pick(PRICE_TYPES, one("price")),
    photos: one("photos") === "1", seller: one("seller"), sort: pick(SORTS, one("sort")) ?? "newest", attrs,
  };
}

/** كلمات البحث بلا "ال" التعريف، ليجد "براد" إعلان "البراد" والعكس */
export const searchWords = (q: string) =>
  normalizeArabic(q).split(" ").filter(Boolean).slice(0, 8).map((w) => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w));

const L = t.listings;

export function searchWhere(s: SearchQuery, viewerId: string | null): SQL | undefined {
  const c: (SQL | undefined)[] = [];
  if (s.q) {
    const words = searchWords(s.q);
    if (/^\d{4,}$/.test(normalizeArabic(s.q))) c.push(or(eq(L.id, Math.min(Number(normalizeArabic(s.q)), 2147483647)), like(L.searchText, `%${words[0]}%`)));
    else c.push(...words.map((w) => like(L.searchText, `%${w}%`)));
  }
  if (s.category) c.push(or(eq(L.categoryId, s.category), eq(L.rootCategoryId, s.category)));
  if (s.place) c.push(or(eq(L.governorateId, s.place), eq(L.cityId, s.place), eq(L.areaId, s.place)));
  if (s.condition) c.push(eq(L.condition, s.condition));
  if (s.priceType) c.push(eq(L.priceType, s.priceType));
  if (s.min !== undefined) c.push(gte(L.price, s.min));
  if (s.max !== undefined) c.push(lte(L.price, s.max));
  // لا معنى لمقارنة الليرة بالدولار، فالسعر يُقارن ضمن عملة واحدة دائمًا.
  if (s.currency || s.min !== undefined || s.max !== undefined || s.sort.startsWith("price")) c.push(eq(L.currency, s.currency ?? "SYP"), isNotNull(L.price));
  if (s.photos) c.push(exists(db.select({ x: sql`1` }).from(t.photos).where(eq(t.photos.listingId, L.id))));
  if (s.seller) c.push(eq(L.userId, s.seller));
  for (const a of s.attrs) {
    if (a.op === "eq") c.push(sql`${L.attributes} @> ${JSON.stringify({ [a.key]: a.value })}::jsonb`);
    else {
      const n = num(a.value);
      if (n === undefined) continue;
      const v = sql`case when ${L.attributes} ->> ${a.key} ~ '^[0-9]{1,12}$' then (${L.attributes} ->> ${a.key})::bigint end`;
      c.push(a.op === "min" ? sql`${v} >= ${n}` : sql`${v} <= ${n}`);
    }
  }
  if (viewerId) c.push(notInArray(L.userId, db.select({ id: t.blocks.blockedId }).from(t.blocks).where(eq(t.blocks.blockerId, viewerId))));
  return and(...c);
}

export const ORDER: Record<Sort, SQL[]> = {
  newest: [desc(L.id)],
  views: [desc(L.viewCount), desc(L.id)],
  price_asc: [sql`${L.price} asc`, desc(L.id)],
  price_desc: [sql`${L.price} desc`, desc(L.id)],
};

export const makeCursor = (sort: Sort, row: { id: number; price: number | null; viewCount: number }) =>
  sort === "newest" ? `${row.id}` : `${sort === "views" ? row.viewCount : row.price}_${row.id}`;

export function afterCursor(sort: Sort, cursor: string | null | undefined): SQL | undefined {
  if (!cursor) return undefined;
  const m = /^(?:(\d{1,15})_)?(\d{1,9})$/.exec(cursor);
  if (!m || (sort === "newest") !== (m[1] === undefined)) throw badRequest("رابط الصفحة التالية غير صالح");
  const id = Number(m[2]);
  if (sort === "newest") return sql`${L.id} < ${id}`;
  const v = Number(m[1]);
  const column = sort === "views" ? L.viewCount : L.price;
  return sort === "price_asc"
    ? sql`(${column} > ${v} or (${column} = ${v} and ${L.id} < ${id}))`
    : sql`(${column} < ${v} or (${column} = ${v} and ${L.id} < ${id}))`;
}

export const activeOnly = eq(L.status, "active");
export const byIds = (ids: number[]) => inArray(L.id, ids);
