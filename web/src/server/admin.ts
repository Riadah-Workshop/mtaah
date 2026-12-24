import { and, count, desc, eq, gte, inArray, isNull, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { LISTING_STATUS, type ListingStatus } from "@shared/catalog";
import { normalizeArabic } from "@shared/format";
import { clearCatalogCache } from "./catalog";
import { badRequest, notFound } from "./errors";
import { listingWhere, toCards } from "./listings";
import { notify, notifySavedSearches } from "./notify";

const log = (adminId: string, action: string, target: string, details = "") => db.insert(t.auditLog).values({ adminId, action, target, details });
export const ADMIN_PAGE = 30;

export async function overview() {
  const day = (n: number) => new Date(Date.now() - n * 86_400_000);
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0].n;
  const L = t.listings;
  const [active, pending, sold, users, newUsers, newListings, openReports, openContacts, messages, daily, top, places] = await Promise.all([
    n(db.select({ n: count() }).from(L).where(eq(L.status, "active"))),
    n(db.select({ n: count() }).from(L).where(eq(L.status, "pending"))),
    n(db.select({ n: count() }).from(L).where(eq(L.status, "sold"))),
    n(db.select({ n: count() }).from(t.user)),
    n(db.select({ n: count() }).from(t.user).where(gte(t.user.createdAt, day(7)))),
    n(db.select({ n: count() }).from(L).where(gte(L.createdAt, day(7)))),
    n(db.select({ n: count() }).from(t.reports).where(isNull(t.reports.resolvedAt))),
    n(db.select({ n: count() }).from(t.contactMessages).where(isNull(t.contactMessages.resolvedAt))),
    n(db.select({ n: count() }).from(t.messages).where(gte(t.messages.createdAt, day(7)))),
    db.select({ day: sql<string>`to_char(${L.createdAt}, 'YYYY-MM-DD')`, n: count() }).from(L).where(gte(L.createdAt, day(13))).groupBy(sql`1`),
    db.select({ name: t.categories.nameAr, n: count() }).from(L).innerJoin(t.categories, eq(t.categories.id, L.rootCategoryId)).where(eq(L.status, "active")).groupBy(t.categories.nameAr).orderBy(desc(count())).limit(8),
    db.select({ name: t.locations.nameAr, n: count() }).from(L).innerJoin(t.locations, eq(t.locations.id, L.governorateId)).where(eq(L.status, "active")).groupBy(t.locations.nameAr).orderBy(desc(count())).limit(14),
  ]);
  const byDay = Array.from({ length: 14 }, (_, i) => { const d = day(13 - i).toISOString().slice(0, 10); return { day: d, n: daily.find((x) => x.day === d)?.n ?? 0 }; });
  return { active, pending, sold, users, newUsers, newListings, openReports, openContacts, messages, byDay, top, places };
}

export async function adminListings(p: { status?: string; q?: string; page: number }) {
  const status = p.status && Object.hasOwn(LISTING_STATUS, p.status) ? (p.status as ListingStatus) : undefined;
  const q = normalizeArabic(p.q ?? "");
  const where = and(status && eq(t.listings.status, status), q ? (/^\d+$/.test(q) && Number(q) < 2 ** 31 ? eq(t.listings.id, Number(q)) : like(t.listings.searchText, `%${q}%`)) : undefined);
  const [rows, [{ n }]] = await Promise.all([listingWhere(where, ADMIN_PAGE, p.page * ADMIN_PAGE), db.select({ n: count() }).from(t.listings).where(where)]);
  const [cards, owners] = await Promise.all([toCards(rows, null), rows.length ? db.select({ id: t.user.id, name: t.user.name }).from(t.user).where(inArray(t.user.id, rows.map((r) => r.userId))) : []]);
  return { total: n, items: cards.map((c, i) => ({ ...c, moderationNote: rows[i].moderationNote, owner: owners.find((o) => o.id === rows[i].userId) ?? null })) };
}

export const moderateInput = z.object({ action: z.enum(["approve", "reject", "hold"]), note: z.string().trim().max(300).default("") })
  .refine((v) => v.action !== "reject" || v.note.length > 2, { path: ["note"], message: "اكتب سبب الرفض ليصل إلى صاحب الإعلان" });

export async function moderateListing(adminId: string, id: number, v: z.output<typeof moderateInput>) {
  const [row] = await db.select().from(t.listings).where(eq(t.listings.id, id));
  if (!row) throw notFound("الإعلان غير موجود");
  const status: ListingStatus = v.action === "approve" ? "active" : v.action === "reject" ? "rejected" : "pending";
  await db.update(t.listings).set({ status, moderationNote: v.action === "approve" ? null : v.note || null }).where(eq(t.listings.id, id));
  await db.update(t.reports).set({ resolvedAt: new Date(), resolution: v.action === "approve" ? "الإعلان سليم" : v.action === "reject" ? "رُفض الإعلان" : "أُوقف للمراجعة" }).where(and(eq(t.reports.listingId, id), isNull(t.reports.resolvedAt)));
  await log(adminId, { approve: "قبول إعلان", reject: "رفض إعلان", hold: "إيقاف إعلان" }[v.action], `#${id} ${row.title}`, v.note);
  if (status !== row.status && v.action === "approve") {
    await notify([row.userId], { type: "moderation", title: "إعلانك متاح الآن", body: row.title, link: `/listing/${id}` });
    await notifySavedSearches({ ...row, status });
  }
  if (v.action === "reject") await notify([row.userId], { type: "moderation", title: "لم يُقبل إعلانك", body: `${row.title}: ${v.note}`, link: "/account" });
}

export async function openReports() {
  const reporter = db.$with("reporter").as(db.select({ id: t.user.id, name: sql<string>`${t.user.name}`.as("reporter_name") }).from(t.user));
  return db.with(reporter).select({ r: t.reports, title: t.listings.title, status: t.listings.status, owner: t.user.name, reporter: reporter.name }).from(t.reports)
    .leftJoin(t.listings, eq(t.listings.id, t.reports.listingId)).innerJoin(t.user, eq(t.user.id, t.reports.reportedUserId)).innerJoin(reporter, eq(reporter.id, t.reports.reporterId))
    .where(isNull(t.reports.resolvedAt)).orderBy(desc(t.reports.createdAt)).limit(200);
}
export async function dismissReport(adminId: string, id: string) {
  const [row] = await db.update(t.reports).set({ resolvedAt: new Date(), resolution: "لا مخالفة" }).where(eq(t.reports.id, id)).returning();
  if (!row) throw notFound("البلاغ غير موجود");
  await log(adminId, "إغلاق بلاغ", `#${row.listingId ?? ""}`, row.details);
}

export async function adminUsers(p: { q?: string; page: number }) {
  const q = p.q?.trim().toLowerCase();
  const where = q ? or(like(sql`lower(${t.user.name})`, `%${q}%`), like(sql`lower(${t.user.email})`, `%${q}%`), like(t.user.phone, `%${q}%`)) : undefined;
  const [items, [{ n }]] = await Promise.all([
    db.select({ id: t.user.id, name: t.user.name, email: t.user.email, role: t.user.role, banned: t.user.banned, banReason: t.user.banReason, createdAt: t.user.createdAt, listings: sql<number>`(select count(*)::int from listings l where l.user_id = "user"."id")` })
      .from(t.user).where(where).orderBy(desc(t.user.createdAt)).limit(ADMIN_PAGE).offset(p.page * ADMIN_PAGE),
    db.select({ n: count() }).from(t.user).where(where),
  ]);
  return { items, total: n };
}

export const banInput = z.object({ banned: z.boolean(), reason: z.string().trim().max(300).default("") }).refine((v) => !v.banned || v.reason.length > 2, { path: ["reason"], message: "اكتب سبب الإيقاف" });
export async function setBanned(adminId: string, id: string, v: z.output<typeof banInput>) {
  if (id === adminId) throw badRequest("لا يمكنك إيقاف حسابك");
  const [row] = await db.select().from(t.user).where(eq(t.user.id, id));
  if (!row) throw notFound("العضو غير موجود");
  if (row.role === "admin") throw badRequest("لا يمكن إيقاف حساب مدير");
  await db.transaction(async (tx) => {
    await tx.update(t.user).set({ banned: v.banned, banReason: v.banned ? v.reason : null }).where(eq(t.user.id, id));
    if (!v.banned) return;
    await tx.delete(t.session).where(eq(t.session.userId, id));
    await tx.update(t.listings).set({ status: "hidden" }).where(and(eq(t.listings.userId, id), eq(t.listings.status, "active")));
    await tx.update(t.reports).set({ resolvedAt: new Date(), resolution: "أُوقف العضو" }).where(and(eq(t.reports.reportedUserId, id), isNull(t.reports.resolvedAt)));
  });
  await log(adminId, v.banned ? "إيقاف عضو" : "رفع الإيقاف", `${row.name} (${row.email})`, v.reason);
}

export async function adminCategories() {
  return db.select({ id: t.categories.id, parentId: t.categories.parentId, nameAr: t.categories.nameAr, active: t.categories.active, sort: t.categories.sort, listings: sql<number>`(select count(*)::int from listings l where l.category_id = "categories"."id" or l.root_category_id = "categories"."id")` })
    .from(t.categories).orderBy(t.categories.sort);
}
export const categoryInput = z.object({ nameAr: z.string().trim().min(2, "اكتب اسم القسم").max(40), active: z.boolean() });
export async function updateCategory(adminId: string, id: string, v: z.output<typeof categoryInput>) {
  const [row] = await db.update(t.categories).set(v).where(eq(t.categories.id, id)).returning();
  if (!row) throw notFound("القسم غير موجود");
  clearCatalogCache();
  await log(adminId, "تعديل قسم", row.nameAr, v.active ? "ظاهر" : "مخفي");
}
export const newCategoryInput = z.object({ parentId: z.string().min(1, "اختر القسم الرئيسي"), nameAr: z.string().trim().min(2, "اكتب اسم القسم").max(40) });
export async function addCategory(adminId: string, v: z.output<typeof newCategoryInput>) {
  const [parent] = await db.select().from(t.categories).where(and(eq(t.categories.id, v.parentId), isNull(t.categories.parentId)));
  if (!parent) throw badRequest("القسم الرئيسي غير موجود");
  const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${t.categories.sort}), 0)::int + 1` }).from(t.categories).where(eq(t.categories.parentId, parent.id));
  const id = `${parent.id}-${crypto.randomUUID().slice(0, 8)}`;
  await db.insert(t.categories).values({ id, parentId: parent.id, nameAr: v.nameAr, sort: Math.max(next, parent.sort + 1), fields: [], noCondition: parent.noCondition });
  clearCatalogCache();
  await log(adminId, "إضافة قسم", `${parent.nameAr} › ${v.nameAr}`);
  return { id };
}

export const contactInbox = () => db.select().from(t.contactMessages).where(isNull(t.contactMessages.resolvedAt)).orderBy(desc(t.contactMessages.createdAt)).limit(200);
export async function resolveContact(adminId: string, id: string) {
  const [row] = await db.update(t.contactMessages).set({ resolvedAt: new Date() }).where(eq(t.contactMessages.id, id)).returning();
  if (!row) throw notFound("الرسالة غير موجودة");
  await log(adminId, "إغلاق رسالة تواصل", row.email);
}

export const recentAudit = () => db.select({ l: t.auditLog, admin: t.user.name }).from(t.auditLog).leftJoin(t.user, eq(t.user.id, t.auditLog.adminId)).orderBy(desc(t.auditLog.id)).limit(100);

export const broadcastInput = z.object({ title: z.string().trim().min(3, "اكتب عنوان الإشعار").max(60), body: z.string().trim().min(3, "اكتب نص الإشعار").max(200) });
export async function broadcast(adminId: string, v: z.output<typeof broadcastInput>) {
  await log(adminId, "إشعار للجميع", v.title, v.body);
  const users = await db.select({ id: t.user.id }).from(t.user).where(eq(t.user.banned, false));
  for (let i = 0; i < users.length; i += 500) await notify(users.slice(i, i + 500).map((u) => u.id), { type: "broadcast", ...v, link: "/" });
  return { sent: users.length };
}
