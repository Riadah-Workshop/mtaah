import { and, asc, count, desc, eq, gte, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { CONDITIONS, CURRENCIES, LIMITS, PRICE_TYPES, REPORT_REASONS, type Condition, type Currency, type FieldDef, type PriceType, type ReportReason } from "@shared/catalog";
import { formatNumber, formatPrice, normalizeArabic } from "@shared/format";
import type { Home, ListingCard, ListingDetail, Page } from "@shared/types";
import { countGovernorates, getCategories, resolveCategory, resolvePlace } from "./catalog";
import { ApiError, badRequest, forbidden, notFound } from "./errors";
import { needsReview } from "./moderation";
import { notify, notifySavedSearches } from "./notify";
import { removePhotos, toPhoto } from "./photos";
import { rateLimit } from "./rate-limit";
import { activeOnly, afterCursor, makeCursor, ORDER, parseSearch, searchWhere, type SearchQuery } from "./search";
import { getSeller } from "./users";

const L = t.listings;
type Row = typeof L.$inferSelect;
const PAGE = 24;

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const listingInput = z.object({
  title: z.string().trim().min(5, "اكتب عنوانًا من 5 أحرف على الأقل").max(LIMITS.title, `العنوان أطول من ${LIMITS.title} حرفًا`),
  description: z.string().trim().min(10, "اكتب وصفًا من 10 أحرف على الأقل").max(LIMITS.description, "الوصف طويل جدًا"),
  categoryId: z.string({ error: "اختر القسم" }).min(1, "اختر القسم"),
  placeId: z.string({ error: "اختر المحافظة" }).min(1, "اختر المحافظة"),
  priceType: z.enum(keys(PRICE_TYPES), { error: "اختر طريقة التسعير" }),
  price: z.number({ error: "اكتب السعر بالأرقام" }).int("اكتب السعر بلا كسور").positive("السعر يجب أن يكون أكبر من صفر").max(1e12, "السعر كبير جدًا").nullish(),
  currency: z.enum(keys(CURRENCIES)).default("SYP"),
  condition: z.enum(keys(CONDITIONS)).nullish(),
  attributes: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  phone: z.string().trim().transform((v) => normalizeArabic(v.replace(/^\+/, "00")).replace(/\s/g, "")).pipe(z.string().regex(/^(\d{9,15})?$/, "رقم الجوال غير صحيح")).nullish(),
  whatsapp: z.boolean().default(false),
  photoIds: z.array(z.uuid()).max(LIMITS.photos, `الحد الأقصى ${LIMITS.photos} صور`).default([]),
}).superRefine((v, ctx) => {
  if ((v.priceType === "fixed" || v.priceType === "negotiable") && !v.price) ctx.addIssue({ code: "custom", path: ["price"], message: "اكتب السعر، أو اختر «السعر عند التواصل»" });
});
export type ListingInput = z.input<typeof listingInput>;

function cleanAttributes(fields: FieldDef[], raw: Record<string, string | number>) {
  const out: Record<string, string | number> = {};
  for (const f of fields) {
    const v = raw[f.key];
    if (v === undefined || v === "") continue;
    if (f.type === "select") {
      if (!f.options?.includes(String(v))) throw badRequest(`قيمة «${f.label}» غير صحيحة`);
      out[f.key] = String(v);
    } else {
      const n = typeof v === "number" ? v : Number(normalizeArabic(v).replace(/\s/g, ""));
      if (!Number.isInteger(n) || n < 0 || n > 1e9) throw badRequest(`اكتب «${f.label}» رقمًا صحيحًا`);
      out[f.key] = n;
    }
  }
  return out;
}

const showValue = (f: FieldDef, v: string | number) => `${typeof v === "number" ? formatNumber(v) : v}${f.unit ? ` ${f.unit}` : ""}`;

/* ---------- القراءة ---------- */
export async function toCards(rows: Row[], viewerId: string | null): Promise<ListingCard[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [photos, mine, categories] = await Promise.all([
    db.select().from(t.photos).where(inArray(t.photos.listingId, ids)).orderBy(asc(t.photos.position)),
    viewerId ? db.select({ id: t.favorites.listingId }).from(t.favorites).where(and(eq(t.favorites.userId, viewerId), inArray(t.favorites.listingId, ids))) : [],
    getCategories(),
  ]);
  const favorited = new Set(mine.map((f) => f.id));
  return rows.map((r) => {
    const own = photos.filter((p) => p.listingId === r.id);
    const category = categories.find((c) => c.id === r.categoryId);
    return {
      id: r.id, title: r.title, priceType: r.priceType, price: r.price, currency: r.currency, condition: r.condition, status: r.status,
      place: r.placeName, categoryId: r.categoryId, categoryName: category?.nameAr ?? "", photo: own[0] ? toPhoto(own[0]) : null, photoCount: own.length,
      views: r.viewCount, favorites: r.favoriteCount, favorited: favorited.has(r.id), createdAt: r.createdAt.toISOString(),
      highlights: (category?.fields ?? []).filter((f) => f.card && r.attributes[f.key] !== undefined).slice(0, 3).map((f) => showValue(f, r.attributes[f.key])),
    };
  });
}

export async function searchListings(s: SearchQuery, viewerId: string | null, cursor?: string | null, limit = PAGE): Promise<Page<ListingCard>> {
  const rows = await db.select().from(L).where(and(activeOnly, searchWhere(s, viewerId), afterCursor(s.sort, cursor))).orderBy(...ORDER[s.sort]).limit(limit + 1);
  const page = rows.slice(0, limit);
  return { items: await toCards(page, viewerId), nextCursor: rows.length > limit ? makeCursor(s.sort, page[page.length - 1]) : null };
}

export const countListings = async (s: SearchQuery, viewerId: string | null) =>
  (await db.select({ n: count() }).from(L).where(and(activeOnly, searchWhere(s, viewerId))))[0].n;

/** الأكثر مشاهدة خلال آخر 7 أيام، لا منذ النشر، حتى لا تحتكر الإعلانات القديمة القائمة */
export async function trending(viewerId: string | null, limit = 12, scope?: { category?: string; place?: string }): Promise<ListingCard[]> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  const views = db.select({ id: t.listingViews.listingId, n: count().as("n") }).from(t.listingViews).where(gte(t.listingViews.day, since)).groupBy(t.listingViews.listingId).as("v");
  const where = and(activeOnly, searchWhere(parseSearch(scope ?? {}), viewerId));
  const rows = await db.select({ row: L }).from(L).innerJoin(views, eq(views.id, L.id)).where(where).orderBy(desc(views.n), desc(L.id)).limit(limit);
  return toCards(rows.map((r) => r.row), viewerId);
}

export async function home(viewerId: string | null): Promise<Home> {
  const all = parseSearch({});
  const [top, latest, free, listings, governorates] = await Promise.all([
    trending(viewerId), searchListings(all, viewerId), searchListings(parseSearch({ price: "free" }), viewerId, null, 8), countListings(all, null), countGovernorates(),
  ]);
  return { trending: top, latest, free: free.items, totals: { listings, governorates } };
}

export async function getListing(id: number, viewer: { id: string; role: string } | null): Promise<ListingDetail> {
  const [row] = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await db.select().from(L).where(eq(L.id, id)) : [];
  const isOwner = row?.userId === viewer?.id;
  if (!row || (!["active", "sold"].includes(row.status) && !isOwner && viewer?.role !== "admin")) throw notFound("هذا الإعلان لم يعد متاحًا");
  const [[card], photos, categories, seller] = await Promise.all([
    toCards([row], viewer?.id ?? null),
    db.select().from(t.photos).where(eq(t.photos.listingId, id)).orderBy(asc(t.photos.position)),
    getCategories(), getSeller(row.userId),
  ]);
  const fields = categories.find((c) => c.id === row.categoryId)?.fields ?? [];
  return {
    ...card, description: row.description, photos: photos.map(toPhoto), rawAttributes: row.attributes,
    attributes: fields.filter((f) => row.attributes[f.key] !== undefined).map((f) => ({ key: f.key, label: f.label, value: showValue(f, row.attributes[f.key]) })),
    placeIds: [row.governorateId, row.cityId, row.areaId].filter((x) => x !== null), hasPhone: Boolean(row.phone), phone: isOwner ? row.phone : null, whatsapp: row.whatsapp, seller, isOwner,
  };
}

export async function similarListings(l: ListingDetail, viewerId: string | null) {
  const near = await searchListings(parseSearch({ category: l.categoryId, place: l.placeIds[0] }), viewerId, null, 9);
  const items = near.items.filter((x) => x.id !== l.id);
  if (items.length < 4) {
    const more = await searchListings(parseSearch({ category: l.categoryId }), viewerId, null, 12);
    for (const x of more.items) if (x.id !== l.id && !items.some((y) => y.id === x.id)) items.push(x);
  }
  return items.slice(0, 8);
}

export async function myListings(userId: string) {
  const rows = await db.select().from(L).where(eq(L.userId, userId)).orderBy(desc(L.id)).limit(300);
  const cards = await toCards(rows, userId);
  return cards.map((c, i) => ({ ...c, moderationNote: rows[i].moderationNote }));
}

export async function favoriteListings(userId: string) {
  const rows = await db.select({ row: L }).from(t.favorites).innerJoin(L, eq(L.id, t.favorites.listingId))
    .where(and(eq(t.favorites.userId, userId), inArray(L.status, ["active", "sold"]))).orderBy(desc(t.favorites.createdAt)).limit(300);
  return toCards(rows.map((r) => r.row), userId);
}

/** رقم الجوال لا يُرسل مع الصفحة، بل عند طلبه وبعد الدخول، لمنع جمع الأرقام آليًا */
export async function revealPhone(id: number, userId: string) {
  await rateLimit(`phone:${userId}`, 40, 3600);
  const [row] = await db.select({ phone: L.phone, whatsapp: L.whatsapp }).from(L).where(and(eq(L.id, id), activeOnly));
  if (!row?.phone) throw notFound("لا يوجد رقم لهذا الإعلان");
  return { phone: row.phone, whatsapp: row.whatsapp };
}

/* ---------- الكتابة ---------- */
async function prepare(input: ListingInput) {
  const v = listingInput.parse(input);
  const { category, root, hasChildren } = await resolveCategory(v.categoryId);
  if (hasChildren) throw badRequest("اختر القسم الفرعي أيضًا");
  const place = await resolvePlace(v.placeId);
  const attributes = cleanAttributes(category.fields, v.attributes);
  const priced = v.priceType !== "free" && v.priceType !== "contact";
  return {
    photoIds: v.photoIds,
    values: {
      title: v.title, description: v.description, categoryId: category.id, rootCategoryId: root.id, priceType: v.priceType as PriceType,
      price: priced ? (v.price ?? null) : null, currency: v.currency as Currency, condition: root.noCondition ? null : ((v.condition ?? null) as Condition | null), attributes,
      governorateId: place.governorateId, cityId: place.cityId, areaId: place.areaId, placeName: place.placeName, phone: v.phone || null, whatsapp: Boolean(v.phone && v.whatsapp),
      searchText: normalizeArabic([v.title, category.nameAr, root.nameAr, ...place.names, ...Object.values(attributes), v.description].join(" ")),
    },
  };
}

async function attachPhotos(tx: Pick<typeof db, "select" | "update">, listingId: number, userId: string, photoIds: string[]) {
  const ids = [...new Set(photoIds)];
  const owned = ids.length
    ? await tx.select({ id: t.photos.id }).from(t.photos).where(and(inArray(t.photos.id, ids), eq(t.photos.userId, userId), or(isNull(t.photos.listingId), eq(t.photos.listingId, listingId))))
    : [];
  if (owned.length !== ids.length) throw badRequest("إحدى الصور غير موجودة. أعد رفعها.");
  await tx.update(t.photos).set({ listingId: null }).where(eq(t.photos.listingId, listingId));
  for (const [position, id] of ids.entries()) await tx.update(t.photos).set({ listingId, position }).where(eq(t.photos.id, id));
}

export async function createListing(userId: string, input: ListingInput) {
  const { values, photoIds } = await prepare(input);
  await rateLimit(`listing:${userId}`, 20, 86_400);
  const [dupe] = await db.select({ id: L.id }).from(L).where(and(eq(L.userId, userId), eq(L.title, values.title), eq(L.description, values.description), activeOnly));
  if (dupe) throw new ApiError(409, "duplicate", "نشرت إعلانًا مطابقًا من قبل. يمكنك تعديله بدل تكراره.");
  const review = needsReview(`${values.title} ${values.description}`);
  const row = await db.transaction(async (tx) => {
    const [created] = await tx.insert(L).values({ ...values, userId, status: review ? "pending" : "active" }).returning();
    await attachPhotos(tx, created.id, userId, photoIds);
    return created;
  });
  return { id: row.id, status: row.status, afterResponse: () => (row.status === "active" ? notifySavedSearches(row) : Promise.resolve()) };
}

async function ownListing(id: number, userId: string) {
  const [row] = await db.select().from(L).where(eq(L.id, id));
  if (!row) throw notFound("الإعلان غير موجود");
  if (row.userId !== userId) throw forbidden("هذا الإعلان ليس لك");
  return row;
}

export async function updateListing(id: number, userId: string, input: ListingInput) {
  const old = await ownListing(id, userId);
  if (old.status === "rejected") throw forbidden("رفضت الإدارة هذا الإعلان، ولا يمكن تعديله");
  const { values, photoIds } = await prepare(input);
  const status = needsReview(`${values.title} ${values.description}`) ? "pending" : old.status;
  await db.transaction(async (tx) => {
    await tx.update(L).set({ ...values, status, updatedAt: new Date() }).where(eq(L.id, id));
    await attachPhotos(tx, id, userId, photoIds);
  });
  const dropped = status === "active" && old.price && values.price && old.currency === values.currency && values.price < old.price;
  return {
    id, status,
    afterResponse: async () => {
      if (!dropped) return;
      const fans = await db.select({ id: t.favorites.userId }).from(t.favorites).where(and(eq(t.favorites.listingId, id), ne(t.favorites.userId, userId)));
      await notify(fans.map((f) => f.id), { type: "price_drop", title: "انخفض سعر إعلان في مفضلتك", body: `${values.title}: ${formatPrice(values)}`, link: `/listing/${id}` });
    },
  };
}

export async function setListingStatus(id: number, userId: string, status: "active" | "sold" | "hidden") {
  const row = await ownListing(id, userId);
  if (row.status === "pending" || row.status === "rejected") throw forbidden("الإعلان لدى الإدارة، ولا يمكن تغيير حالته الآن");
  await db.update(L).set({ status, updatedAt: new Date() }).where(eq(L.id, id));
}

export async function deleteListing(id: number, by: { id: string; role: string }) {
  if (by.role !== "admin") await ownListing(id, by.id);
  const photos = await db.select().from(t.photos).where(eq(t.photos.listingId, id));
  await db.delete(L).where(eq(L.id, id));
  await removePhotos(photos);
}

export async function recordView(id: number, viewer: string) {
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ userId: L.userId }).from(L).where(and(eq(L.id, id), activeOnly));
    if (!row || viewer === `u:${row.userId}`) return;
    const added = await tx.insert(t.listingViews).values({ listingId: id, viewer, day: new Date().toISOString().slice(0, 10) }).onConflictDoNothing().returning({ id: t.listingViews.listingId });
    if (added.length) await tx.update(L).set({ viewCount: sql`${L.viewCount} + 1` }).where(eq(L.id, id));
  });
}

export async function setFavorite(id: number, userId: string, on: boolean) {
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ id: L.id }).from(L).where(and(eq(L.id, id), inArray(L.status, ["active", "sold"])));
    if (!row) throw notFound("هذا الإعلان لم يعد متاحًا");
    const where = and(eq(t.favorites.userId, userId), eq(t.favorites.listingId, id));
    const changed: unknown[] = on
      ? await tx.insert(t.favorites).values({ userId, listingId: id }).onConflictDoNothing().returning()
      : await tx.delete(t.favorites).where(where).returning();
    if (changed.length) await tx.update(L).set({ favoriteCount: sql`${L.favoriteCount} + ${on ? 1 : -1}` }).where(eq(L.id, id));
  });
}

export const reportInput = z.object({ reason: z.enum(keys(REPORT_REASONS), { error: "اختر سبب البلاغ" }), details: z.string().trim().max(1000).default("") });
const AUTO_REVIEW_REPORTS = 5;

export async function reportListing(id: number, userId: string, input: { reason: ReportReason; details: string }) {
  const [row] = await db.select().from(L).where(eq(L.id, id));
  if (!row) throw notFound("الإعلان غير موجود");
  if (row.userId === userId) throw badRequest("لا يمكنك الإبلاغ عن إعلانك");
  await db.insert(t.reports).values({ reporterId: userId, listingId: id, reportedUserId: row.userId, ...input }).onConflictDoUpdate({ target: [t.reports.reporterId, t.reports.listingId], set: { ...input, resolvedAt: null, resolution: null, createdAt: new Date() } });
  const [{ open }] = await db.select({ open: count() }).from(t.reports).where(and(eq(t.reports.listingId, id), isNull(t.reports.resolvedAt)));
  if (open >= AUTO_REVIEW_REPORTS && row.status === "active") await db.update(L).set({ status: "pending", moderationNote: "أُوقف مؤقتًا بعد عدة بلاغات" }).where(eq(L.id, id));
}

export const listingWhere = (where: SQL | undefined, limit: number, offset: number) => db.select().from(L).where(where).orderBy(desc(L.id)).limit(limit).offset(offset);
