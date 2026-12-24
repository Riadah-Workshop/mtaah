import { and, avg, count, desc, eq, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import type { Me, Review, Seller } from "@shared/types";
import { unreadMessages } from "./chat";
import { badRequest, forbidden, notFound } from "./errors";
import { unreadNotifications } from "./notify";
import { removePhotos } from "./photos";
import type { SessionUser } from "./session";

export async function getSeller(id: string): Promise<Seller> {
  const [[u], [active], [rating]] = await Promise.all([
    db.select({ id: t.user.id, name: t.user.name, image: t.user.image, createdAt: t.user.createdAt }).from(t.user).where(and(eq(t.user.id, id), eq(t.user.banned, false))),
    db.select({ n: count() }).from(t.listings).where(and(eq(t.listings.userId, id), eq(t.listings.status, "active"))),
    db.select({ avg: avg(t.reviews.rating), n: count() }).from(t.reviews).where(eq(t.reviews.sellerId, id)),
  ]);
  if (!u) throw notFound("هذا الحساب غير متاح");
  return { id: u.id, name: u.name, image: u.image, joinedAt: u.createdAt.toISOString(), activeListings: active.n, rating: rating.avg ? Math.round(Number(rating.avg) * 10) / 10 : null, ratingCount: rating.n };
}

export async function me(u: SessionUser): Promise<Me> {
  const [[row], messages, notes] = await Promise.all([db.select({ phone: t.user.phone }).from(t.user).where(eq(t.user.id, u.id)), unreadMessages(u.id), unreadNotifications(u.id)]);
  return { ...u, phone: row?.phone ?? null, unreadMessages: messages, unreadNotifications: notes };
}

export const profileInput = z.object({ name: z.string().trim().min(2, "اكتب اسمًا من حرفين على الأقل").max(50, "الاسم طويل جدًا"), phone: z.string().trim().regex(/^(\+?\d{9,15})?$/, "رقم الجوال غير صحيح").nullish() });
export const updateProfile = (id: string, v: z.output<typeof profileInput>) =>
  db.update(t.user).set({ name: v.name, phone: v.phone || null, updatedAt: new Date() }).where(eq(t.user.id, id));

/** حذف نهائي: الحساب والإعلانات والمحادثات والصور. شرط من Apple وGoogle. */
export async function deleteAccount(id: string) {
  const photos = await db.select().from(t.photos).where(eq(t.photos.userId, id));
  await db.delete(t.user).where(eq(t.user.id, id));
  await removePhotos(photos);
}

export async function setBlocked(blockerId: string, blockedId: string, on: boolean) {
  if (blockerId === blockedId) throw badRequest("لا يمكنك حظر نفسك");
  await getSeller(blockedId);
  if (on) await db.insert(t.blocks).values({ blockerId, blockedId }).onConflictDoNothing();
  else await db.delete(t.blocks).where(and(eq(t.blocks.blockerId, blockerId), eq(t.blocks.blockedId, blockedId)));
}
export const blockedUsers = (id: string) =>
  db.select({ id: t.user.id, name: t.user.name, image: t.user.image }).from(t.blocks).innerJoin(t.user, eq(t.user.id, t.blocks.blockedId)).where(eq(t.blocks.blockerId, id));

/** التقييم لمن تبادل الرسائل مع البائع فعلًا، حتى لا تُشترى التقييمات أو تُلفّق */
export async function canReview(authorId: string, sellerId: string) {
  const rows = await db.selectDistinct({ sender: t.messages.senderId }).from(t.messages).innerJoin(t.conversations, eq(t.conversations.id, t.messages.conversationId))
    .where(and(eq(t.conversations.buyerId, authorId), eq(t.conversations.sellerId, sellerId), inArray(t.messages.senderId, [authorId, sellerId])));
  return rows.length === 2;
}
export const reviewInput = z.object({ rating: z.number().int().min(1, "اختر عدد النجوم").max(5), comment: z.string().trim().max(500, "التعليق طويل جدًا").default("") });
export async function addReview(authorId: string, sellerId: string, v: z.output<typeof reviewInput>) {
  if (!(await canReview(authorId, sellerId))) throw forbidden("يمكنك التقييم بعد أن تتبادل الرسائل مع البائع");
  await db.insert(t.reviews).values({ authorId, sellerId, ...v }).onConflictDoUpdate({ target: [t.reviews.authorId, t.reviews.sellerId], set: { ...v, createdAt: new Date() } });
}
export async function listReviews(sellerId: string): Promise<Review[]> {
  const rows = await db.select({ r: t.reviews, author: t.user.name }).from(t.reviews).innerJoin(t.user, eq(t.user.id, t.reviews.authorId)).where(eq(t.reviews.sellerId, sellerId)).orderBy(desc(t.reviews.createdAt)).limit(50);
  return rows.map(({ r, author }) => ({ id: r.id, author, rating: r.rating, comment: r.comment, createdAt: r.createdAt.toISOString() }));
}

export const savedSearchInput = z.object({ name: z.string().trim().min(1).max(80), query: z.record(z.string().max(40), z.string().max(120)).refine((q) => Object.keys(q).length > 0 && Object.keys(q).length <= 20, "اختر كلمة أو مرشّحًا واحدًا على الأقل") });
export async function saveSearch(userId: string, v: z.output<typeof savedSearchInput>) {
  const [{ n }] = await db.select({ n: count() }).from(t.savedSearches).where(eq(t.savedSearches.userId, userId));
  if (n >= 20) throw badRequest("وصلت إلى الحد الأقصى: 20 عملية بحث محفوظة");
  const [row] = await db.insert(t.savedSearches).values({ userId, ...v }).returning({ id: t.savedSearches.id });
  return row;
}
export const listSavedSearches = (userId: string) => db.select({ id: t.savedSearches.id, name: t.savedSearches.name, query: t.savedSearches.query }).from(t.savedSearches).where(eq(t.savedSearches.userId, userId)).orderBy(desc(t.savedSearches.createdAt));
export const deleteSavedSearch = (id: string, userId: string) => db.delete(t.savedSearches).where(and(eq(t.savedSearches.id, id), eq(t.savedSearches.userId, userId)));

export async function savePushToken(userId: string, token: string) {
  await db.insert(t.pushTokens).values({ token, userId }).onConflictDoUpdate({ target: t.pushTokens.token, set: { userId } });
}
export const deletePushToken = (userId: string, token: string) => db.delete(t.pushTokens).where(and(eq(t.pushTokens.token, token), eq(t.pushTokens.userId, userId)));

export const isBlockedBetween = async (a: string, b: string) =>
  (await db.select({ x: t.blocks.blockerId }).from(t.blocks).where(or(and(eq(t.blocks.blockerId, a), eq(t.blocks.blockedId, b)), and(eq(t.blocks.blockerId, b), eq(t.blocks.blockedId, a))))).length > 0;
