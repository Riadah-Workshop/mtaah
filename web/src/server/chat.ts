import { and, desc, eq, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { LIMITS } from "@shared/catalog";
import type { ConversationDetail, ConversationItem } from "@shared/types";
import { badRequest, forbidden, notFound } from "./errors";
import { push } from "./notify";
import { toPhoto } from "./photos";
import { rateLimit } from "./rate-limit";
import { canReview, isBlockedBetween } from "./users";

const C = t.conversations;
export const messageInput = z.object({ body: z.string().trim().min(1, "اكتب رسالة أولًا").max(LIMITS.message, "الرسالة طويلة جدًا") });

const mine = (userId: string) => or(eq(C.buyerId, userId), eq(C.sellerId, userId));
const readAt = (userId: string) => sql`case when ${C.buyerId} = ${userId} then ${C.buyerReadAt} else ${C.sellerReadAt} end`;
const unreadCount = (userId: string) =>
  sql<number>`(select count(*)::int from messages m where m.conversation_id = "conversations"."id" and m.sender_id <> ${userId} and m.created_at > coalesce(${readAt(userId)}, 'epoch'))`;

export async function unreadMessages(userId: string): Promise<number> {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(t.messages).innerJoin(C, eq(C.id, t.messages.conversationId))
    .where(and(mine(userId), ne(t.messages.senderId, userId), sql`${t.messages.createdAt} > coalesce(${readAt(userId)}, 'epoch')`));
  return row.n;
}

export async function startConversation(listingId: number, buyerId: string, body: string) {
  const [listing] = await db.select().from(t.listings).where(and(eq(t.listings.id, listingId), eq(t.listings.status, "active")));
  if (!listing) throw notFound("هذا الإعلان لم يعد متاحًا");
  if (listing.userId === buyerId) throw badRequest("هذا إعلانك");
  if (await isBlockedBetween(buyerId, listing.userId)) throw forbidden("لا يمكن مراسلة هذا المستخدم");
  await rateLimit(`chat-start:${buyerId}`, 30, 3600);
  await db.insert(C).values({ listingId, buyerId, sellerId: listing.userId }).onConflictDoNothing();
  const [row] = await db.select({ id: C.id }).from(C).where(and(eq(C.listingId, listingId), eq(C.buyerId, buyerId)));
  return { id: row.id, sent: await sendMessage(row.id, buyerId, body) };
}

async function access(id: string, userId: string) {
  const [row] = z.uuid().safeParse(id).success ? await db.select().from(C).where(and(eq(C.id, id), mine(userId))) : [];
  if (!row) throw notFound("المحادثة غير موجودة");
  return { ...row, peerId: row.buyerId === userId ? row.sellerId : row.buyerId, isBuyer: row.buyerId === userId };
}

export async function sendMessage(id: string, senderId: string, body: string) {
  const c = await access(id, senderId);
  if (await isBlockedBetween(senderId, c.peerId)) throw forbidden("لا يمكن مراسلة هذا المستخدم");
  await rateLimit(`chat:${senderId}`, 60, 60);
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(t.messages).values({ conversationId: id, senderId, body, createdAt: now });
    await tx.update(C).set({ lastMessage: body.slice(0, 140), lastAt: now, ...(c.isBuyer ? { buyerReadAt: now } : { sellerReadAt: now }) }).where(eq(C.id, id));
  });
  return { peerId: c.peerId, conversationId: id };
}

export async function pushMessage(m: { peerId: string; conversationId: string }, senderName: string, body: string) {
  await push([m.peerId], { type: "message", title: senderName, body: body.slice(0, 140), link: `/messages/${m.conversationId}` });
}

// أسماء صريحة: drizzle يحذف اسم الجدول من الأعمدة داخل sql في استعلام الجدول الواحد
const thumb = sql<string | null>`(select p.key from photos p where p.listing_id = "listings"."id" order by p.position limit 1)`;
const thumbUrl = (key: string | null) => (key ? toPhoto({ id: "", key, width: 0, height: 0 }).thumb : null);

export async function listConversations(userId: string): Promise<ConversationItem[]> {
  const rows = await db
    .select({ c: C, title: t.listings.title, status: t.listings.status, thumb, peer: { id: t.user.id, name: t.user.name, image: t.user.image }, unread: unreadCount(userId) })
    .from(C).innerJoin(t.listings, eq(t.listings.id, C.listingId))
    .innerJoin(t.user, sql`${t.user.id} = case when ${C.buyerId} = ${userId} then ${C.sellerId} else ${C.buyerId} end`)
    .where(and(mine(userId), ne(C.lastMessage, ""))).orderBy(desc(C.lastAt)).limit(200);
  return rows.map((r) => ({ id: r.c.id, listing: { id: r.c.listingId, title: r.title, thumb: thumbUrl(r.thumb), status: r.status }, peer: r.peer, lastMessage: r.c.lastMessage, lastAt: r.c.lastAt.toISOString(), unread: r.unread }));
}

export async function getConversation(id: string, userId: string): Promise<ConversationDetail> {
  const c = await access(id, userId);
  await db.update(C).set(c.isBuyer ? { buyerReadAt: new Date() } : { sellerReadAt: new Date() }).where(eq(C.id, id));
  const [[listing], [peer], latest, [block], reviewable] = await Promise.all([
    db.select({ id: t.listings.id, title: t.listings.title, status: t.listings.status, thumb }).from(t.listings).where(eq(t.listings.id, c.listingId)),
    db.select({ id: t.user.id, name: t.user.name, image: t.user.image }).from(t.user).where(eq(t.user.id, c.peerId)),
    db.select().from(t.messages).where(eq(t.messages.conversationId, id)).orderBy(desc(t.messages.createdAt)).limit(300),
    db.select().from(t.blocks).where(and(eq(t.blocks.blockerId, userId), eq(t.blocks.blockedId, c.peerId))),
    c.isBuyer ? canReview(userId, c.sellerId) : false,
  ]);
  const peerRead = c.isBuyer ? c.sellerReadAt : c.buyerReadAt;
  return {
    id, listing: { ...listing, thumb: thumbUrl(listing.thumb) }, peer, blocked: Boolean(block), canReview: reviewable,
    messages: latest.reverse().map((m) => ({ id: m.id, body: m.body, mine: m.senderId === userId, createdAt: m.createdAt.toISOString(), read: Boolean(peerRead && peerRead >= m.createdAt) })),
  };
}
