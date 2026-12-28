/** ضريبة البيع وأنواع التقدير السعري. النسب من القانون 15 لعام 2021. */
export const TAX_KINDS = {
  home: { label: "سكني", percent: 1 },
  roof: { label: "سطح سكني", percent: 1 },
  landIn: { label: "أرض داخل المخطط التنظيمي", percent: 2 },
  landOut: { label: "أرض خارج المخطط التنظيمي", percent: 1 },
  other: { label: "تجاري أو صناعي أو غير سكني", percent: 3 },
} as const;
export type TaxKind = keyof typeof TAX_KINDS;

const REGISTRATION_PERCENT = 0.1;
const HOME_DISCOUNT = 0.3;
const FAMILY_GIFT_SHARE = 0.15;

/**
 * value هي القيمة الرائجة لدى المالية لا سعر العقد.
 * discounted: هل طُبق تخفيض السكني (30% منذ آب 2025) على الرقم المدخل مسبقًا؟
 */
export function salesTax({ kind, value, familyGift = false, discounted = false }: { kind: TaxKind; value: number; familyGift?: boolean; discounted?: boolean }) {
  const base = kind === "home" && !discounted ? value * (1 - HOME_DISCOUNT) : value;
  const tax = Math.round((base * TAX_KINDS[kind].percent * (familyGift ? FAMILY_GIFT_SHARE : 1)) / 100);
  const registration = Math.round((base * REGISTRATION_PERCENT) / 100);
  return { base: Math.round(base), percent: TAX_KINDS[kind].percent, tax, registration, total: tax + registration };
}

/** الدونم للأرض الزراعية والمتر لغيرها، كما يتداولها الناس */
export type ValueType = { label: string; category: string; use?: string; unit: 1 | 1000 };
export const LAND_USES = ["سكنية", "زراعية", "تجارية", "صناعية"];
export const VALUE_TYPES: Record<string, ValueType> = {
  apartments: { label: "شقة", category: "apartments", unit: 1 },
  houses: { label: "بيت أو فيلا", category: "houses", unit: 1 },
  "land-home": { label: "أرض سكنية", category: "land", use: "سكنية", unit: 1 },
  "land-farm": { label: "أرض زراعية", category: "land", use: "زراعية", unit: 1000 },
  "land-shop": { label: "أرض تجارية", category: "land", use: "تجارية", unit: 1 },
  "land-industrial": { label: "أرض صناعية", category: "land", use: "صناعية", unit: 1 },
  farms: { label: "مزرعة", category: "farms", unit: 1000 },
  shops: { label: "محل تجاري", category: "shops", unit: 1 },
  offices: { label: "مكتب أو عيادة", category: "offices", unit: 1 },
  warehouses: { label: "مستودع أو معمل", category: "warehouses", unit: 1 },
};
export const unitName = (unit: 1 | 1000) => (unit === 1 ? "المتر المربع" : "الدونم");
/** نوع التقدير الموافق لإعلان، إن أمكن تحديده */
export const valueTypeOf = (category: string, use?: string | number) => Object.keys(VALUE_TYPES).find((k) => VALUE_TYPES[k].category === category && VALUE_TYPES[k].use === (category === "land" ? use : undefined));

/** وسيط سعر المتر المعروض للشقق بالدولار، من مصدر خارجي منشور */
export const PUBLISHED_PRICES: Record<string, { city: string; usd: number; note?: string }> = {
  damascus: { city: "دمشق", usd: 1127 }, aleppo: { city: "حلب", usd: 669 }, homs: { city: "حمص", usd: 256, note: "من 15 إعلانًا فقط" },
};

/** يفتح البحث على جهاز المستخدم وبحسابه. متاح لا يجمع شيئًا من الموقعين. */
export function searchLinks(type: string, place: string) {
  const q = encodeURIComponent(`${VALUE_TYPES[type].label} للبيع ${place} سعر`);
  return { google: `https://www.google.com/search?q=${q}`, facebook: `https://www.facebook.com/search/posts/?q=${q}` };
}
