/** بيانات للتجربة على جهاز المطوّر فقط: npm run db:demo */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { count, eq } from "drizzle-orm";
import { CategoryIcon } from "../src/components/icons";
import { db, t } from "../src/db";
import { auth } from "../src/lib/auth";
import { resolveCategory, searchPlaces } from "../src/server/catalog";
import { sendMessage, startConversation } from "../src/server/chat";
import { createListing, type ListingInput } from "../src/server/listings";
import { uploadPhoto } from "../src/server/photos";
import { addReview } from "../src/server/users";

if (process.env.NODE_ENV === "production") throw new Error("بيانات التجربة ليست للإنتاج");
if ((await db.select({ n: count() }).from(t.listings))[0].n > 0) throw new Error("القاعدة فيها إعلانات. شغّل السكربت على قاعدة فارغة.");

const PASSWORD = "demo-12345";
const people = [["سامر الحسن", "admin@demo.test"], ["رنا قاسم", "rana@demo.test"], ["أبو كريم للسيارات", "karim@demo.test"], ["لينا الخطيب", "lina@demo.test"], ["معرض النور", "nour@demo.test"]];
const users: string[] = [];
for (const [name, email] of people) users.push((await auth.api.signUpEmail({ body: { name, email, password: PASSWORD } })).user.id);
await db.update(t.user).set({ role: "admin" }).where(eq(t.user.id, users[0]));

type Item = [category: string, title: string, place: string, priceType: ListingInput["priceType"], price: number, currency: "SYP" | "USD", attributes: Record<string, string | number>, description: string];
const items: Item[] = [
  ["cars", "كيا ريو 2011 فحص كامل", "المزة", "negotiable", 8200, "USD", { deal: "للبيع", make: "كيا", year: "2011", km: 142000, gear: "أوتوماتيك", fuel: "بنزين" }, "سيارة نظيفة، دهان الوكالة ما عدا الرفرف الأمامي. إطارات جديدة ومكيف يعمل. السعر قابل للتفاوض بعد المعاينة."],
  ["apartments", "شقة طابق ثالث مع مصعد وإطلالة", "المالكي", "fixed", 165000, "USD", { deal: "للبيع", rooms: "4", area: 170, baths: "2", floor: "3", finish: "سوبر ديلوكس", furnished: "غير مفروش", deed: "طابو أخضر" }, "أربع غرف وصالون، قبلية شرقية، تدفئة مركزية وموقف سيارة. جاهزة للسكن فورًا."],
  ["smartphones", "آيفون 15 برو 256 مع كرتونته", "العزيزية", "fixed", 720, "USD", { brand: "آبل", storage: "256GB" }, "استعمال سنة، البطارية 91٪، دون خدوش. مع الكرتونة والشاحن الأصلي."],
  ["fridges", "براد سامسونج 20 قدمًا نوفروست", "حمص", "negotiable", 38000, "SYP", {}, "يعمل بصمت وتبريده ممتاز. البيع بسبب السفر، والنقل على المشتري."],
  ["apartments", "شقة مفروشة للإيجار الشهري", "اللاذقية", "fixed", 2500, "SYP", { deal: "للإيجار", rooms: "2", area: 85, floor: "2", furnished: "مفروش", finish: "ديلوكس" }, "قريبة من الكورنيش، ماء وكهرباء دائمان، إنترنت مشمول. للعائلات."],
  ["solar-panels", "ستة ألواح 550 واط مع قواعدها", "درعا", "fixed", 540, "USD", {}, "مستعملة ثمانية أشهر فقط. الألواح سليمة ويمكن فحصها قبل الشراء."],
  ["living", "طقم كنب سبعة مقاعد خشب زان", "حماة", "exchange", 45000, "SYP", {}, "قماش مخمل زيتي، نظيف جدًا. أقبل المبادلة بطاولة سفرة مع فرق السعر."],
  ["power-tools", "مثقاب بوش مع طقم ريش كامل", "طرطوس", "fixed", 6500, "SYP", {}, "مستعمل مرتين فقط. الحقيبة والريش الأصلية موجودة."],
  ["books", "كتب بكالوريا علمي كاملة", "السويداء", "free", 0, "SYP", {}, "كتب العام الماضي بحالة جيدة. لوجه الله لأي طالب يحتاجها."],
  ["cars", "هيونداي أفانتي 2010 مانيوال", "الزبداني", "fixed", 7400, "USD", { deal: "للبيع", make: "هيونداي", year: "2010", km: 180000, gear: "عادي", fuel: "بنزين" }, "محرك وعلبة سرعة بحالة ممتازة. تحتاج إلى فرش المقاعد فقط."],
  ["land", "أرض زراعية ثلاثة دونمات على الطريق", "سلمية", "contact", 0, "USD", { deal: "للبيع", area: 3000, use: "زراعية", deed: "طابو زراعي" }, "على الطريق العام مباشرة، فيها بئر وكهرباء قريبة. السعر بعد المعاينة."],
  ["strollers", "عربة أطفال تُطوى بيد واحدة", "إدلب", "free", 0, "SYP", {}, "كبر ابننا ولم نعد نحتاجها. تعمل جيدًا وتحتاج إلى غسيل."],
  ["laptops", "لابتوب لينوفو للدراسة والعمل", "دير الزور", "negotiable", 290, "USD", {}, "معالج i5 وذاكرة 16 وقرص 512. البطارية تدوم أربع ساعات."],
  ["washers", "غسالة إل جي 8 كيلو أوتوماتيك", "جرمانا", "fixed", 31000, "SYP", {}, "محرك ديركت درايف، تعمل بلا صوت. ما زالت مركّبة ويمكن تجربتها."],
  ["motorcycles", "دراجة هوندا 150 موديل 2020", "الحسكة", "fixed", 950, "USD", { year: "2020", km: 21000 }, "نظامية بأوراقها، صيانة حديثة، وإطاران جديدان."],
  ["livestock", "خمس نعاج عواس مع مواليدها", "الرقة", "negotiable", 1400, "USD", {}, "عمر سنتين، ملقّحة وبصحة جيدة. المعاينة في المزرعة."],
];
const looks = [["#1F3FBC", "#8FA4F5"], ["#17693B", "#A7DDBB"], ["#A85800", "#FFD58A"], ["#5B2A86", "#CDB1E8"], ["#0F5C6E", "#9ED8E4"]];

/** صورة رمزية للتجربة: أيقونة القسم على خلفية ملوّنة */
async function picture(icon: string | null, n: number) {
  const [dark, light] = looks[n % looks.length];
  const glyph = renderToStaticMarkup(createElement(CategoryIcon, { name: icon, width: 420, height: 420, x: 390, y: 220, color: "#fff", strokeWidth: 1.4 }));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="${light}"/><circle cx="${n % 2 ? 260 : 940}" cy="700" r="620" fill="${dark}"/><g>${glyph}</g></svg>`;
  return new File([svg], "demo.svg");
}

const ids: number[] = [];
for (let round = 0; round < 3; round++) {
  for (const [i, [categoryId, title, place, priceType, price, currency, attributes, description]] of items.entries()) {
    const n = round * items.length + i;
    const owner = users[1 + (n % 4)];
    const { root } = await resolveCategory(categoryId);
    const [where] = await searchPlaces(place);
    const photoIds: string[] = [];
    if (n % 9 !== 8) for (let k = 0; k <= n % 3; k++) photoIds.push((await uploadPhoto(owner, await picture(root.icon, n + k))).id);
    const { id } = await createListing(owner, {
      categoryId, title: round ? `${title} (${round + 1})` : title, description, placeId: where.id, priceType, price: price || null, currency, attributes, photoIds,
      condition: root.noCondition ? null : (["good", "like_new", "new"] as const)[n % 3], phone: "0933000000", whatsapp: true,
    });
    await db.update(t.listings).set({ createdAt: new Date(Date.now() - (47 - n) * 7 * 3_600_000) }).where(eq(t.listings.id, id));
    const views = (n * 37) % 90;
    if (views) await db.insert(t.listingViews).values(Array.from({ length: views }, (_, v) => ({ listingId: id, viewer: `demo:${v}`, day: new Date(Date.now() - (v % 6) * 86_400_000).toISOString().slice(0, 10) })));
    await db.update(t.listings).set({ viewCount: views }).where(eq(t.listings.id, id));
    ids.push(id);
  }
}
const chat = await startConversation(ids[0], users[2] === users[1 + (0 % 4)] ? users[3] : users[2], "مرحبًا، هل ما زال متاحًا؟");
await sendMessage(chat.id, users[1], "أهلًا، نعم متاح. يمكنك المعاينة اليوم بعد الخامسة.");
await addReview(users[2], users[1], { rating: 5, comment: "صادقة في الوصف وسهلة التعامل." });
console.log(`${ids.length} إعلانًا للتجربة. الدخول: ${people.map((p) => p[1]).join(" ، ")} وكلمة المرور ${PASSWORD}`);
process.exit(0);
