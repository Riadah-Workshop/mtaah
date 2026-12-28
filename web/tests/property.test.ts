import { beforeAll, describe, expect, it } from "vitest";
import { VALUE_TYPES, salesTax } from "@shared/property-money";
import { DOCUMENTS, TOPICS, askGuide } from "@shared/property-guide";
import { checkProperty, firstUnanswered, questionsFor, resultText, toggleAnswer, type Answers } from "@shared/property-check";
import { SOURCES } from "@shared/property-sources";
import { CATEGORY_SEED } from "@shared/catalog";
import { t, type Db } from "@/db";
import { createListing } from "@/server/listings";
import { marketValue } from "@/server/valuation";
import { addUser, listing, testDb } from "./helpers";

const clean: Answers = Object.fromEntries(Object.entries({
  role: "buyer", doc: "tabu", use: "home", gov: "damascus", extract: "fresh", match: "yes", marks: "none", seller: "owner", shares: "sole", occupant: "empty", build: "yes", nationality: "yes", permit: "yes",
}).map(([k, v]) => [k, [v]]));
const check = (over: Record<string, string | string[]>) => checkProperty({ ...clean, ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, [v].flat()])) });
const ids = (over: Record<string, string | string[]>) => check(over).findings.map((f) => f.id);

describe("فحص أوراق العقار", () => {
  it("لا يجد عائقًا في ملف كامل، ولا يدّعي توثيق الملكية", () => {
    expect(firstUnanswered(clean)).toBeNull();
    const r = check({});
    expect(r).toMatchObject({ level: "clear", findings: [] });
    expect(resultText(r)).not.toMatch(/موثّق|مضمون/);
  });
  it("لا يعطي نتيجة سليمة بلا بيان قيد حديث مهما كانت الوثيقة", () => {
    for (const doc of ["tabu", "temp", "judgment", "poa", "contract"]) for (const extract of ["no", "old"]) expect(check({ doc, extract }).level, `${doc} ${extract}`).not.toBe("clear");
  });
  it("لا يعدّ الوكالة أو العقد القطعي أو السند المؤقت كافيًا", () => {
    expect(ids({ doc: "poa", scope: "yes", irrevocable: "yes", notary: "yes", principal: "yes" })).toEqual(["poa-unrecorded"]);
    expect(ids({ doc: "contract", terms: "yes" })).toEqual(["contract"]);
    expect(ids({ doc: "temp" })).toEqual(["temp-deed"]);
  });
  it("يوقف الدفع عند الإشارات والحالات الخطرة", () => {
    const risky: Record<string, string | string[]>[] = [{ marks: "seizure" }, { marks: ["mortgage", "ban"] }, { marks: "lawsuit" }, { marks: "expropriation" }, { match: "no" }, { seller: "unregistered" }, { seller: "heir" }, { shares: "missing" }, { nationality: "no" }];
    for (const over of risky) expect(check(over).level, JSON.stringify(over)).toBe("stop");
    expect(check({ marks: "mortgage" }).level).toBe("fix");
    expect(check({ marks: ["mortgage", "ban"] }).findings[0].level).toBe("stop");
  });
  it("يفرّق في الحكم بين القطعي والمنفذ والمتقادم", () => {
    const judged = { doc: "judgment", final: "yes" };
    expect(check({ ...judged, executed: "yes" }).level).toBe("clear");
    expect(ids({ ...judged, executed: "no", age: "no", marks: "none" })).toEqual(["no-lawsuit-mark", "not-executed"]);
    expect(ids({ ...judged, executed: "no", age: "no", marks: "lawsuit" })).toEqual(["own-lawsuit", "not-executed"]);
    expect(check({ ...judged, executed: "no", age: "yes", marks: "lawsuit" }).level).toBe("stop");
    expect(check({ ...judged, final: "no", executed: "no", age: "no" }).level).toBe("stop");
  });
  it("يسأل عن كل نوع عقار بما يخصه، ويتجاهل أجوبة أسئلة لم تعد ظاهرة", () => {
    const asks = (use: string, more: Answers = {}) => questionsFor({ ...clean, use: [use], ...more }).map((q) => q.id);
    expect(asks("farm")).toEqual(expect.arrayContaining(["origin", "border", "well"]));
    expect(asks("shop")).toContain("lease");
    expect(asks("land", { plan: ["yes"] })).not.toContain("border");
    expect(asks("land", { plan: ["no"] })).toContain("border");
    expect(asks("home", { plan: ["no"] })).not.toContain("border");
    expect(ids({ border: "yes", well: "unlicensed", scope: "no" })).toEqual([]);
    expect(ids({ use: "farm", origin: "reclaimed", border: "yes", well: "none" })).toEqual(["reclaimed", "border"]);
  });
  it("كل جواب «لا أعرف» يظهر في النتيجة", () => {
    for (const doc of ["tabu", "poa", "judgment", "contract"]) for (const use of ["home", "land", "farm", "shop", "industrial"]) {
      const base: Answers = { ...clean, doc: [doc], use: [use], executed: ["no"], final: ["yes"], age: ["no"], plan: ["no"] };
      for (const q of questionsFor(base)) {
        if (!q.options.some(([v]) => v === "unknown")) continue;
        const known = Object.fromEntries(questionsFor(base).map((x) => [x.id, base[x.id] ?? [x.options[0][0]]]));
        const before = checkProperty({ ...known, [q.id]: ["yes"] }).findings.map((f) => f.title);
        const after = checkProperty({ ...known, [q.id]: ["unknown"] }).findings.map((f) => f.title);
        expect(after, `${doc} ${use} ${q.id}`).not.toEqual(before);
      }
    }
  });
  it("يلغي «لا توجد إشارات» غيرها والعكس", () => {
    const marks = questionsFor(clean).find((q) => q.id === "marks")!;
    expect(toggleAnswer(marks, ["seizure", "mortgage"], "none")).toEqual(["none"]);
    expect(toggleAnswer(marks, ["none"], "mortgage")).toEqual(["mortgage"]);
    expect(toggleAnswer(marks, ["mortgage"], "mortgage")).toEqual([]);
  });
  it("ينبّه إلى وقف المعاملات في السويداء للحكم والوكالة والعقد", () => {
    expect(ids({ gov: "as-suwayda", doc: "contract", terms: "yes" })).toContain("suwayda");
    expect(ids({ gov: "as-suwayda" })).not.toContain("suwayda");
  });
});

describe("ضريبة البيع", () => {
  it("تطبق نسب القانون 15 وتخفيض السكني", () => {
    expect(salesTax({ kind: "home", value: 100_000_000 })).toMatchObject({ base: 70_000_000, tax: 700_000, registration: 70_000 });
    expect(salesTax({ kind: "home", value: 70_000_000, discounted: true }).tax).toBe(700_000);
    expect(salesTax({ kind: "landIn", value: 1_000_000 }).tax).toBe(20_000);
    expect(salesTax({ kind: "landOut", value: 1_000_000 }).tax).toBe(10_000);
    expect(salesTax({ kind: "other", value: 1_000_000 }).tax).toBe(30_000);
    expect(salesTax({ kind: "other", value: 1_000_000, familyGift: true }).tax).toBe(4_500);
  });
});

describe("أسئلة المرشد", () => {
  it("يجد الجواب رغم اختلاف الصياغة", () => {
    const first = (q: string) => askGuide(q)[0]?.id;
    expect(first("هل العقد القطعي يكفي")).toBe("contract");
    expect(first("شو الضريبة على بيع بيت")).toBe("tax");
    expect(first("البائع معه وكالة من أخوه")).toBe("poa");
    expect(first("بدي اشتري ارض زراعية فيها بئر")).toBe("farm");
    expect(first("على العقار حجز")).toBe("marks");
    expect(first("بيت لورثة")).toBe("inherit");
    expect(first("قرار حكم محكمة")).toBe("judgment");
  });
  it("يجد كل موضوع بسؤاله، ويعترف حين لا يعرف", () => {
    for (const topic of TOPICS) expect(askGuide(topic.q).map((x) => x.id), topic.q).toContain(topic.id);
    expect(askGuide("ما أفضل مطعم شاورما")).toEqual([]);
    expect(askGuide("")).toEqual([]);
  });
  it("لا تشير إلى مصدر غير موجود", () => {
    for (const id of [...TOPICS.flatMap((x) => x.sources), ...DOCUMENTS.map((d) => d.source)]) expect(SOURCES[id].url).toMatch(/^https:/);
  });
});

describe("القيمة السوقية", () => {
  let db: Db;
  let area: { id: string; parentId: string | null };
  const flat = (user: string, price: number, over = {}) => createListing(user, listing({ title: `شقة ${user} ${price} ${Math.random()}`, categoryId: "apartments", condition: null, placeId: area.id, currency: "USD", priceType: "fixed", price, attributes: { deal: "للبيع", area: "100" }, ...over }));
  beforeAll(async () => {
    db = await testDb();
    for (const u of ["a", "b", "c"]) await addUser(db, u);
    const rows = await db.select().from(t.locations);
    const city = rows.find((r) => r.parentId === "damascus" && rows.some((x) => x.parentId === r.id))!;
    area = rows.find((r) => r.parentId === city.id)!;
  }, 60_000);

  it("تعترف بقلة الإعلانات ثم تعطي الوسيط والنطاق", async () => {
    await flat("a", 100_000); await flat("b", 110_000); await flat("c", 120_000); await flat("a", 130_000);
    expect((await marketValue("apartments", area.id)).estimates).toEqual([]);
    await flat("b", 140_000);
    const v = await marketValue("apartments", area.id);
    expect(v.estimates).toEqual([{ currency: "USD", place: v.place, low: 1100, mid: 1200, high: 1300, listings: 5 }]);
  });
  it("لا تخلط الإيجار ولا العملات ولا السعر عند التواصل ولا الإعلان بلا مساحة", async () => {
    await flat("a", 500, { attributes: { deal: "للإيجار", area: "100" } });
    await flat("a", 9_000_000, { currency: "SYP" });
    await flat("a", 1, { priceType: "contact", price: null });
    await flat("a", 5_000, { attributes: { deal: "للبيع" } });
    expect((await marketValue("apartments", area.id)).estimates).toMatchObject([{ currency: "USD", mid: 1200, listings: 5 }]);
  });
  it("توسّع النطاق إلى المحافظة وتذكر ذلك", async () => {
    const other = (await db.select().from(t.locations)).find((r) => r.parentId === "damascus" && r.id !== area.parentId)!;
    expect((await marketValue("apartments", other.id)).estimates).toMatchObject([{ place: "دمشق", listings: 5 }]);
  });
  it("تحسب الأرض الزراعية بالدونم وتفصلها عن السكنية", async () => {
    for (const [i, u] of ["a", "b", "c", "a", "b"].entries()) await flat(u, 9_000 + i * 3_000, { categoryId: "land", attributes: { deal: "للبيع", area: "3000", use: "زراعية" } });
    expect((await marketValue("land-farm", area.id)).estimates).toMatchObject([{ mid: 5000 }]);
    expect((await marketValue("land-home", area.id)).estimates).toEqual([]);
  });
  it("لا تكفي إعلانات بائع واحد", async () => {
    for (let i = 0; i < 6; i++) await flat("a", 50_000 + i, { categoryId: "shops" });
    expect((await marketValue("shops", area.id)).estimates).toEqual([]);
  });
  it("ترفض نوعًا أو مكانًا غير معروف", async () => {
    await expect(marketValue("constructor", "damascus")).rejects.toMatchObject({ status: 400 });
    await expect(marketValue("apartments", "nowhere")).rejects.toMatchObject({ status: 404 });
  });
  it("أنواعها أقسام موجودة", () => {
    const real = CATEGORY_SEED.find((c) => c.id === "real-estate")!.children.map((c) => c.id);
    for (const v of Object.values(VALUE_TYPES)) expect(real).toContain(v.category);
  });
});
