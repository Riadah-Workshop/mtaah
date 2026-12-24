import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, serial, smallint, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import type { Condition, Currency, FieldDef, ListingStatus, PriceType, ReportReason } from "@shared/catalog";
import type { LocationType } from "@shared/types";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => at("created_at").notNull().defaultNow();

/* ---------- الحسابات (Better Auth) ---------- */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phone: text("phone"),
  role: text("role").notNull().default("user"),
  banned: boolean("banned").notNull().default(false),
  banReason: text("ban_reason"),
  banExpires: at("ban_expires"),
  createdAt: createdAt(),
  updatedAt: at("updated_at").notNull().defaultNow(),
});
const userRef = (name: string) => text(name).references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  userId: userRef("user_id").notNull(),
  expiresAt: at("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  impersonatedBy: text("impersonated_by"),
  createdAt: createdAt(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: userRef("user_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: at("access_token_expires_at"),
  refreshTokenExpiresAt: at("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [index("account_user_idx").on(t.userId), uniqueIndex("account_provider_idx").on(t.providerId, t.accountId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: at("expires_at").notNull(),
  createdAt: createdAt(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- المرجعيات ---------- */
export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").references((): AnyPgColumn => categories.id),
  nameAr: text("name_ar").notNull(),
  icon: text("icon"),
  fields: jsonb("fields").$type<FieldDef[]>().notNull().default([]),
  noCondition: boolean("no_condition").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [index("categories_parent_idx").on(t.parentId)]);

export const locations = pgTable("locations", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").references((): AnyPgColumn => locations.id),
  type: text("type").$type<LocationType>().notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en"),
  searchName: text("search_name").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  childCount: integer("child_count").notNull().default(0),
}, (t) => [
  index("locations_parent_idx").on(t.parentId, t.nameAr),
  index("locations_search_idx").using("gin", sql`${t.searchName} gin_trgm_ops`),
]);

/* ---------- الإعلانات ---------- */
export const listings = pgTable("listings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity({ startWith: 1001 }),
  userId: userRef("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  categoryId: text("category_id").notNull().references(() => categories.id),
  rootCategoryId: text("root_category_id").notNull().references(() => categories.id),
  priceType: text("price_type").$type<PriceType>().notNull(),
  price: bigint("price", { mode: "number" }),
  currency: text("currency").$type<Currency>().notNull().default("SYP"),
  condition: text("condition").$type<Condition>(),
  attributes: jsonb("attributes").$type<Record<string, string | number>>().notNull().default({}),
  governorateId: text("governorate_id").notNull().references(() => locations.id),
  cityId: text("city_id").references(() => locations.id),
  areaId: text("area_id").references(() => locations.id),
  placeName: text("place_name").notNull(),
  phone: text("phone"),
  whatsapp: boolean("whatsapp").notNull().default(false),
  status: text("status").$type<ListingStatus>().notNull().default("active"),
  moderationNote: text("moderation_note"),
  searchText: text("search_text").notNull(),
  viewCount: integer("view_count").notNull().default(0),
  favoriteCount: integer("favorite_count").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [
  index("listings_feed_idx").on(t.status, t.id.desc()),
  index("listings_root_idx").on(t.rootCategoryId, t.status, t.id.desc()),
  index("listings_category_idx").on(t.categoryId, t.status, t.id.desc()),
  index("listings_gov_idx").on(t.governorateId, t.status, t.id.desc()),
  index("listings_city_idx").on(t.cityId),
  index("listings_area_idx").on(t.areaId),
  index("listings_user_idx").on(t.userId, t.id.desc()),
  index("listings_views_idx").on(t.status, t.viewCount.desc()),
  index("listings_attributes_idx").using("gin", t.attributes),
  index("listings_search_idx").using("gin", sql`${t.searchText} gin_trgm_ops`),
  check("listings_price_check", sql`${t.price} is null or ${t.price} > 0`),
]);

export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userRef("user_id").notNull(),
  listingId: integer("listing_id").references(() => listings.id, { onDelete: "set null" }),
  key: text("key").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  position: smallint("position").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [index("photos_listing_idx").on(t.listingId, t.position), index("photos_orphan_idx").on(t.createdAt).where(sql`${t.listingId} is null`)]);

/** مشاهدة واحدة لكل زائر في اليوم */
export const listingViews = pgTable("listing_views", {
  listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
  viewer: text("viewer").notNull(),
  day: date("day", { mode: "string" }).notNull(),
}, (t) => [primaryKey({ columns: [t.listingId, t.viewer, t.day] }), index("listing_views_day_idx").on(t.day, t.listingId)]);

export const favorites = pgTable("favorites", {
  userId: userRef("user_id").notNull(),
  listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.listingId] }), index("favorites_listing_idx").on(t.listingId)]);

export const savedSearches = pgTable("saved_searches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userRef("user_id").notNull(),
  name: text("name").notNull(),
  query: jsonb("query").$type<Record<string, string>>().notNull(),
  createdAt: createdAt(),
}, (t) => [index("saved_searches_user_idx").on(t.userId)]);

/* ---------- التواصل ---------- */
export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
  buyerId: userRef("buyer_id").notNull(),
  sellerId: userRef("seller_id").notNull(),
  buyerReadAt: at("buyer_read_at"),
  sellerReadAt: at("seller_read_at"),
  lastMessage: text("last_message").notNull().default(""),
  lastAt: at("last_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("conversations_unique_idx").on(t.listingId, t.buyerId),
  index("conversations_buyer_idx").on(t.buyerId, t.lastAt.desc()),
  index("conversations_seller_idx").on(t.sellerId, t.lastAt.desc()),
]);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: userRef("sender_id").notNull(),
  body: text("body").notNull(),
  createdAt: createdAt(),
}, (t) => [index("messages_conversation_idx").on(t.conversationId, t.createdAt)]);

export const blocks = pgTable("blocks", {
  blockerId: userRef("blocker_id").notNull(),
  blockedId: userRef("blocked_id").notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })]);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  authorId: userRef("author_id").notNull(),
  sellerId: userRef("seller_id").notNull(),
  rating: smallint("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("reviews_unique_idx").on(t.authorId, t.sellerId), index("reviews_seller_idx").on(t.sellerId), check("reviews_rating_check", sql`${t.rating} between 1 and 5`)]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userRef("user_id").notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  link: text("link").notNull(),
  readAt: at("read_at"),
  createdAt: createdAt(),
}, (t) => [index("notifications_user_idx").on(t.userId, t.createdAt.desc())]);

export const pushTokens = pgTable("push_tokens", {
  token: text("token").primaryKey(),
  userId: userRef("user_id").notNull(),
  createdAt: createdAt(),
}, (t) => [index("push_tokens_user_idx").on(t.userId)]);

/* ---------- الإشراف ---------- */
export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: userRef("reporter_id").notNull(),
  listingId: integer("listing_id").references(() => listings.id, { onDelete: "cascade" }),
  reportedUserId: userRef("reported_user_id").notNull(),
  reason: text("reason").$type<ReportReason>().notNull(),
  details: text("details").notNull().default(""),
  resolvedAt: at("resolved_at"),
  resolution: text("resolution"),
  createdAt: createdAt(),
}, (t) => [index("reports_open_idx").on(t.resolvedAt, t.createdAt), uniqueIndex("reports_once_idx").on(t.reporterId, t.listingId)]);

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  body: text("body").notNull(),
  resolvedAt: at("resolved_at"),
  createdAt: createdAt(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  adminId: text("admin_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target").notNull(),
  details: text("details").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("audit_log_created_idx").on(t.createdAt)]);
