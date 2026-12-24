import { CURRENCIES, PRICE_TYPES, type Currency, type PriceType } from "./catalog";

const digits = (n: number) => String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const formatNumber = digits;

export function formatPrice(l: { priceType: PriceType; price: number | null; currency: Currency }): string {
  if (l.priceType === "free" || l.priceType === "contact") return PRICE_TYPES[l.priceType];
  if (l.price == null) return l.priceType === "exchange" ? PRICE_TYPES.exchange : PRICE_TYPES.contact;
  return `${digits(l.price)} ${CURRENCIES[l.currency].label}`;
}

/** العدد مع المعدود وفق قواعد العربية: 1 إعلان، إعلانان، 3 إعلانات، 11 إعلانًا، 100 إعلان */
export function count(n: number, [one, two, few, many]: [string, string, string, string]): string {
  if (n === 0) return `لا ${few}`;
  if (n === 1) return `${one} واحد`;
  if (n === 2) return two;
  const r = n % 100;
  if (r >= 3 && r <= 10) return `${digits(n)} ${few}`;
  if (r >= 11) return `${digits(n)} ${many}`;
  return `${digits(n)} ${one}`;
}
export const countListings = (n: number) => count(n, ["إعلان", "إعلانان", "إعلانات", "إعلانًا"]);

export function timeAgo(iso: string, now = Date.now()): string {
  const m = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (m < 1) return "الآن";
  const say = (n: number, f: [string, string, string, string]) => `منذ ${n === 1 ? f[0] : n === 2 ? f[1] : n <= 10 ? `${n} ${f[2]}` : `${n} ${f[3]}`}`;
  if (m < 60) return say(m, ["دقيقة", "دقيقتين", "دقائق", "دقيقة"]);
  const h = Math.floor(m / 60);
  if (h < 24) return say(h, ["ساعة", "ساعتين", "ساعات", "ساعة"]);
  const d = Math.floor(h / 24);
  if (d < 30) return say(d, ["يوم", "يومين", "أيام", "يومًا"]);
  const mo = Math.floor(d / 30);
  if (mo < 12) return say(mo, ["شهر", "شهرين", "أشهر", "شهرًا"]);
  return say(Math.floor(d / 365) || 1, ["سنة", "سنتين", "سنوات", "سنة"]);
}

/** توحيد الأحرف والأرقام العربية حتى يجد البحث "أراضي" عند كتابة "اراضى" */
export function normalizeArabic(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
