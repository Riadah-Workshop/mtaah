import { and, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db, t } from "@/db";
import type { NotificationItem } from "@shared/types";
import { parseSearch, searchWhere } from "./search";

type Note = { type: string; title: string; body: string; link: string };

export async function push(userIds: string[], note: Note) {
  if (!userIds.length) return;
  const tokens = await db.select({ token: t.pushTokens.token }).from(t.pushTokens).where(inArray(t.pushTokens.userId, userIds));
  for (let i = 0; i < tokens.length; i += 100) {
    const batch = tokens.slice(i, i + 100);
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10_000),
        body: JSON.stringify(batch.map(({ token }) => ({ to: token, title: note.title, body: note.body, data: { link: note.link }, sound: "default", channelId: "default" }))),
      });
      const { data } = (await res.json()) as { data?: { status: string; details?: { error?: string } }[] };
      const dead = batch.filter((_, j) => data?.[j]?.details?.error === "DeviceNotRegistered").map((b) => b.token);
      if (dead.length) await db.delete(t.pushTokens).where(inArray(t.pushTokens.token, dead));
    } catch (e) {
      console.error("تعذر إرسال إشعار الجوال", e);
    }
  }
}

export async function notify(userIds: string[], note: Note) {
  if (!userIds.length) return;
  await db.insert(t.notifications).values(userIds.map((userId) => ({ userId, ...note })));
  await push(userIds, note);
}

/** ينبّه أصحاب عمليات البحث المحفوظة عند نشر إعلان مطابق */
export async function notifySavedSearches(listing: typeof t.listings.$inferSelect) {
  const q = t.savedSearches.query;
  const oneOf = (key: string, values: (string | null)[]) =>
    or(sql`${q} ->> ${key} is null`, inArray(sql`${q} ->> ${key}`, values.filter((v): v is string => v !== null)));
  const candidates = await db.select().from(t.savedSearches)
    .where(and(oneOf("category", [listing.categoryId, listing.rootCategoryId]), oneOf("place", [listing.governorateId, listing.cityId, listing.areaId]), sql`${t.savedSearches.userId} <> ${listing.userId}`))
    .limit(5000);
  const matched = new Map<string, string>();
  for (const s of candidates) {
    if (matched.has(s.userId)) continue;
    const [hit] = await db.select({ id: t.listings.id }).from(t.listings).where(and(eq(t.listings.id, listing.id), searchWhere(parseSearch(s.query), s.userId)));
    if (hit) matched.set(s.userId, s.name);
  }
  for (const [userId, name] of matched) await notify([userId], { type: "saved_search", title: `متاح الآن: ${name}`, body: listing.title, link: `/listing/${listing.id}` });
}

export async function listNotifications(userId: string): Promise<NotificationItem[]> {
  const rows = await db.select().from(t.notifications).where(eq(t.notifications.userId, userId)).orderBy(desc(t.notifications.createdAt)).limit(60);
  return rows.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, link: n.link, read: n.readAt !== null, createdAt: n.createdAt.toISOString() }));
}
export const markNotificationsRead = (userId: string) =>
  db.update(t.notifications).set({ readAt: new Date() }).where(and(eq(t.notifications.userId, userId), isNull(t.notifications.readAt)));
export const unreadNotifications = async (userId: string) =>
  (await db.select({ n: count() }).from(t.notifications).where(and(eq(t.notifications.userId, userId), isNull(t.notifications.readAt))))[0].n;
