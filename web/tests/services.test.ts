import { rmSync } from "node:fs";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { t, type Db } from "@/db";
import { adminCategories, adminListings, adminUsers, moderateListing, overview, setBanned } from "@/server/admin";
import { listPlaces, resolvePlace, searchPlaces } from "@/server/catalog";
import { getConversation, listConversations, sendMessage, startConversation, unreadMessages } from "@/server/chat";
import { countListings, createListing, deleteListing, favoriteListings, getListing, recordView, reportListing, revealPhone, searchListings, setFavorite, setListingStatus, trending, updateListing } from "@/server/listings";
import { needsReview } from "@/server/moderation";
import { listNotifications } from "@/server/notify";
import { uploadPhoto } from "@/server/photos";
import { parseSearch } from "@/server/search";
import { getObject } from "@/server/storage";
import { addReview, canReview, deleteAccount, getSeller, saveSearch, setBlocked } from "@/server/users";
import { addUser, image, listing, testDb } from "./helpers";

let db: Db;
const [ali, sara, omar, boss] = ["ali", "sara", "omar", "boss"];
const find = async (q: Record<string, string>, viewer: string | null = null) => (await searchListings(parseSearch(q), viewer)).items.map((x) => x.id);

beforeAll(async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("لا شبكة في الاختبارات"); }));
  db = await testDb();
  for (const id of [ali, sara, omar]) await addUser(db, id);
  await addUser(db, boss, "admin");
});
afterAll(() => rmSync("/tmp/mtaah-test-uploads", { recursive: true, force: true }));

describe("المناطق", () => {
  it("تبدأ بالمحافظات الأربع عشرة ثم تنزل إلى الأحياء والقرى", async () => {
    const govs = await listPlaces(null, "");
    expect(govs).toHaveLength(14);
    expect(govs[0].nameAr).toBe("دمشق");
    const cities = await listPlaces("rif-dimashq", "");
    expect(cities.length).toBeGreaterThan(20);
    const villages = await listPlaces(cities.find((c) => c.childCount > 0)!.id, "");
    expect(villages.length).toBeGreaterThan(0);
    expect((await resolvePlace(villages[0].id)).governorateId).toBe("rif-dimashq");
  });
  it("تجد البلدة بالاسم في أي مستوى", async () => {
    const hits = await searchPlaces("سقبا");
    expect(hits[0]).toMatchObject({ nameAr: "سقبا" });
    expect(hits[0].path).toContain("ريف دمشق");
  });
});

describe("الإعلانات", () => {
  let car: number;
  it("تُنشر مباشرة برقم متسلسل", async () => {
    const r = await createListing(ali, listing({ phone: "+963 944 123 456", whatsapp: true }));
    car = r.id;
    expect(r).toMatchObject({ id: 1001, status: "active" });
    const d = await getListing(car, null);
    expect(d.attributes).toContainEqual({ key: "km", label: "المسافة المقطوعة", value: "120,000 كم" });
    expect(d.hasPhone).toBe(true);
    expect(JSON.stringify(d)).not.toContain("944123456");
    expect(await revealPhone(car, sara)).toEqual({ phone: "00963944123456", whatsapp: true });
  });
  it("ترفض البيانات الناقصة والمكررة", async () => {
    await expect(createListing(ali, listing({ price: null }))).rejects.toThrow();
    await expect(createListing(ali, listing({ categoryId: "vehicles", title: "سيارة أخرى" }))).rejects.toThrow("القسم الفرعي");
    await expect(createListing(ali, listing({ attributes: { make: "شركة وهمية" }, title: "سيارة ثالثة" }))).rejects.toThrow("الشركة");
    await expect(createListing(ali, listing())).rejects.toThrow("مطابقًا");
  });
  it("يجدها البحث رغم اختلاف الإملاء والمرشّحات", async () => {
    expect(await find({ q: "الكيا ريو ٢٠١٥" })).toEqual([car]);
    expect(await find({ q: "سياره ممتازه" })).toEqual([car]);
    expect(await find({ q: "1001" })).toEqual([car]);
    expect(await find({ category: "vehicles", place: "damascus", "f.make": "كيا", "f.km.max": "130000", min: "80000", max: "٩٥٠٠٠" })).toEqual([car]);
    expect(await find({ "f.km.max": "100000" })).toEqual([]);
    expect(await find({ min: "1", currency: "USD" })).toEqual([]);
    expect(await find({ q: "%" })).toEqual([car]);
    expect(await find({ q: "'; drop table listings; --" })).toEqual([]);
  });
  it("لا تُكرر ولا تُسقط شيئًا بين الصفحات في كل ترتيب", async () => {
    for (let i = 0; i < 9; i++) await createListing(sara, listing({ title: `شقة للبيع رقم ${i}`, categoryId: "apartments", attributes: {}, price: 100 + (i % 3) }));
    for (const sort of ["newest", "views", "price_asc", "price_desc"]) {
      const q = parseSearch({ sort }), seen: number[] = [];
      let cursor: string | null = null;
      do { const p = await searchListings(q, null, cursor, 4); seen.push(...p.items.map((x) => x.id)); cursor = p.nextCursor; } while (cursor);
      expect(new Set(seen).size).toBe(10);
      expect(seen).toHaveLength(10);
    }
    expect(await countListings(parseSearch({ category: "real-estate" }), null)).toBe(9);
  });
  it("تحسب المشاهدة مرة لكل زائر في اليوم ولا تحسب صاحب الإعلان", async () => {
    for (const v of ["a:1", "a:1", "a:2", `u:${ali}`]) await recordView(car, v);
    expect((await getListing(car, null)).views).toBe(2);
    expect((await trending(null))[0].id).toBe(car);
  });
  it("تحفظ المفضلة وتنبّه عند انخفاض السعر", async () => {
    await setFavorite(car, sara, true);
    await setFavorite(car, sara, true);
    expect(await getListing(car, { id: sara, role: "user" })).toMatchObject({ favorites: 1, favorited: true });
    expect(await favoriteListings(sara)).toHaveLength(1);
    const r = await updateListing(car, ali, listing({ price: 80000 }));
    await r.afterResponse();
    expect((await listNotifications(sara))[0]).toMatchObject({ type: "price_drop" });
  });
  it("تنبّه صاحب البحث المحفوظ عند نشر إعلان مطابق فقط", async () => {
    await saveSearch(omar, { name: "تويوتا في دمشق", query: { category: "cars", place: "damascus", "f.make": "تويوتا" } });
    const post = async (make: string) => (await createListing(ali, listing({ title: `${make} للبيع بسعر جيد`, attributes: { make } }))).afterResponse();
    await post("هوندا");
    expect(await listNotifications(omar)).toHaveLength(0);
    await post("تويوتا");
    expect(await listNotifications(omar)).toHaveLength(1);
  });
  it("تمنع غير المالك من التعديل والحذف", async () => {
    await expect(updateListing(car, sara, listing())).rejects.toMatchObject({ status: 403 });
    await expect(deleteListing(car, { id: sara, role: "user" })).rejects.toMatchObject({ status: 403 });
    await expect(setListingStatus(car, sara, "sold")).rejects.toMatchObject({ status: 403 });
  });
});

describe("الصور", () => {
  it("تُصغّر وتُزال بياناتها المخفية ولا يستخدمها غير صاحبها", async () => {
    const p = await uploadPhoto(ali, new File([new Uint8Array(await image())], "a.jpg"));
    expect(p).toMatchObject({ width: 1600, height: 1200 });
    const meta = await sharp((await getObject(p.url.split("/").pop()!))!).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 1600 });
    expect(meta.exif).toBeUndefined();
    await expect(createListing(sara, listing({ title: "إعلان بصورة غيري", photoIds: [p.id] }))).rejects.toThrow("الصور");
    const { id } = await createListing(ali, listing({ title: "إعلان بصورة لي", photoIds: [p.id] }));
    expect((await getListing(id, null)).photos).toHaveLength(1);
    await deleteListing(id, { id: ali, role: "user" });
    expect(await getObject(p.url.split("/").pop()!)).toBeNull();
  });
  it("ترفض ما ليس صورة ومحاولات قراءة ملفات الخادم", async () => {
    await expect(uploadPhoto(ali, new File(["<svg/>"], "x.jpg"))).rejects.toMatchObject({ status: 400 });
    expect(await getObject("../../package.json")).toBeNull();
  });
});

describe("المحادثات والثقة", () => {
  let conv: string;
  it("تبدأ من إعلان وتحسب غير المقروء", async () => {
    conv = (await startConversation(1001, sara, "مرحبًا، هل السيارة متاحة؟")).id;
    expect((await startConversation(1001, sara, "؟")).id).toBe(conv);
    expect(await unreadMessages(ali)).toBe(2);
    const seen = await getConversation(conv, ali);
    expect(seen.messages.map((m) => m.mine)).toEqual([false, false]);
    expect(await unreadMessages(ali)).toBe(0);
    expect((await getConversation(conv, sara)).messages[0].read).toBe(true);
    expect((await listConversations(sara))[0].peer.id).toBe(ali);
  });
  it("لا يقرؤها طرف ثالث", async () => {
    await expect(getConversation(conv, omar)).rejects.toMatchObject({ status: 404 });
    await expect(sendMessage(conv, omar, "x")).rejects.toMatchObject({ status: 404 });
  });
  it("تسمح بالتقييم بعد تبادل الرسائل فقط", async () => {
    expect(await canReview(sara, ali)).toBe(false);
    await expect(addReview(sara, ali, { rating: 5, comment: "" })).rejects.toMatchObject({ status: 403 });
    await sendMessage(conv, ali, "نعم متاحة");
    await addReview(sara, ali, { rating: 4, comment: "تعامل ممتاز" });
    expect(await getSeller(ali)).toMatchObject({ rating: 4, ratingCount: 1 });
  });
  it("يوقف الحظر المراسلة ويخفي الإعلانات", async () => {
    await setBlocked(sara, ali, true);
    await expect(sendMessage(conv, ali, "x")).rejects.toMatchObject({ status: 403 });
    expect(await find({ q: "كيا" }, sara)).toEqual([]);
    await setBlocked(sara, ali, false);
  });
});

describe("الإشراف", () => {
  it("تحوّل الكلمات الممنوعة إلى المراجعة دون غيرها", async () => {
    expect(needsReview("للبيع مسدس بحالة جيدة")).toBe(true);
    expect(needsReview("صلاح ومسلسلات وأسلاك")).toBe(false);
    const r = await createListing(omar, listing({ title: "بندقية صيد للبيع", categoryId: "misc", attributes: {} }));
    expect(r.status).toBe("pending");
    await expect(getListing(r.id, null)).rejects.toMatchObject({ status: 404 });
    await expect(setListingStatus(r.id, omar, "active")).rejects.toMatchObject({ status: 403 });
    await moderateListing(boss, r.id, { action: "reject", note: "سلعة ممنوعة" });
    expect((await adminListings({ status: "rejected", page: 0 })).total).toBe(1);
    await expect(updateListing(r.id, omar, listing())).rejects.toMatchObject({ status: 403 });
  });
  it("توقف الإعلان بعد خمسة بلاغات من أشخاص مختلفين", async () => {
    const { id } = await createListing(ali, listing({ title: "إعلان مشبوه جدًا" }));
    for (let i = 0; i < 6; i++) await reportListing(id, sara, { reason: "scam", details: "" });
    expect((await getListing(id, null)).status).toBe("active");
    for (let i = 0; i < 4; i++) await reportListing(id, await addUser(db, `reporter${i}`), { reason: "scam", details: "" });
    await expect(getListing(id, null)).rejects.toMatchObject({ status: 404 });
    expect((await overview()).openReports).toBe(5);
  });
  it("تعدّ إعلانات كل عضو وكل قسم", async () => {
    const users = await adminUsers({ page: 0 });
    const mine = await db.$count(t.listings, eq(t.listings.userId, sara));
    expect(users.items.find((u) => u.id === sara)?.listings).toBe(mine);
    expect(mine).toBe(9);
    expect((await adminCategories()).find((c) => c.id === "real-estate")?.listings).toBe(9);
  });
  it("يخفي إيقاف العضو إعلاناته", async () => {
    await setBanned(boss, ali, { banned: true, reason: "احتيال" });
    expect(await find({ seller: ali })).toEqual([]);
    await expect(setBanned(boss, boss, { banned: true, reason: "تجربة" })).rejects.toThrow();
  });
  it("يمحو حذف الحساب كل ما يخصه", async () => {
    await deleteAccount(sara);
    expect(await db.select().from(t.listings).where(eq(t.listings.userId, sara))).toHaveLength(0);
    expect(await db.select().from(t.messages).where(eq(t.messages.senderId, sara))).toHaveLength(0);
  });
});
