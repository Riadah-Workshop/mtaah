/**
 * أقسام متاح وحقول كل قسم. هذا الملف هو البذرة: تُنسخ الأقسام إلى قاعدة
 * البيانات عند التهيئة، ثم تُدار من لوحة الإدارة.
 */
import { LAND_USES } from "./property-money";

export type FieldDef = {
  key: string;
  label: string;
  type: "select" | "number";
  options?: string[];
  unit?: string;
  /** يظهر كمرشّح في البحث */
  filter?: boolean;
  /** يظهر كملخص على بطاقة الإعلان */
  card?: boolean;
};

export type CategorySeed = {
  id: string;
  nameAr: string;
  icon: string;
  fields?: FieldDef[];
  /** الأقسام التي لا معنى لحالة "جديد/مستعمل" فيها */
  noCondition?: boolean;
  children: { id: string; nameAr: string; fields?: FieldDef[] }[];
};

const years = Array.from({ length: 48 }, (_, i) => String(2027 - i));

const deal: FieldDef = { key: "deal", label: "نوع العرض", type: "select", options: ["للبيع", "للإيجار"], filter: true, card: true };
const area: FieldDef = { key: "area", label: "المساحة", type: "number", unit: "م²", filter: true, card: true };
const deed: FieldDef = { key: "deed", label: "نوع الملكية", type: "select", options: ["طابو أخضر", "حكم محكمة", "عقد بيع قطعي", "طابو زراعي", "إسكان", "غير ذلك"], filter: true };
const landUse: FieldDef = { key: "use", label: "صفة الأرض", type: "select", options: LAND_USES, filter: true, card: true };
const home: FieldDef[] = [
  deal,
  { key: "rooms", label: "الغرف", type: "select", options: ["1", "2", "3", "4", "5", "6+"], unit: "غرف", filter: true, card: true },
  area,
  { key: "baths", label: "الحمّامات", type: "select", options: ["1", "2", "3", "4+"] },
  { key: "floor", label: "الطابق", type: "select", options: ["قبو", "أرضي", "1", "2", "3", "4", "5", "6+"] },
  { key: "finish", label: "الإكساء", type: "select", options: ["سوبر ديلوكس", "ديلوكس", "جيد", "على العظم"], filter: true },
  { key: "furnished", label: "الفرش", type: "select", options: ["مفروش", "غير مفروش"], filter: true },
  deed,
];
const vehicle: FieldDef[] = [
  { key: "year", label: "سنة الصنع", type: "select", options: years, filter: true, card: true },
  { key: "km", label: "المسافة المقطوعة", type: "number", unit: "كم", filter: true, card: true },
];
const car: FieldDef[] = [
  deal,
  { key: "make", label: "الشركة", type: "select", options: ["كيا", "هيونداي", "تويوتا", "نيسان", "شيفروليه", "مرسيدس", "بي إم دبليو", "أودي", "فولكس فاغن", "سكودا", "أوبل", "فورد", "هوندا", "مازدا", "ميتسوبيشي", "سوزوكي", "لكزس", "لاند روفر", "جيب", "بيجو", "رينو", "ستروين", "فيات", "سيات", "سوبارو", "دايو", "لادا", "شام", "شيري", "جيلي", "بي واي دي", "إم جي", "تسلا", "غير ذلك"], filter: true, card: true },
  ...vehicle,
  { key: "gear", label: "ناقل الحركة", type: "select", options: ["أوتوماتيك", "عادي"], filter: true, card: true },
  { key: "fuel", label: "الوقود", type: "select", options: ["بنزين", "مازوت", "هايبرد", "كهرباء", "غاز"], filter: true },
];

export const CATEGORY_SEED: CategorySeed[] = [
  {
    id: "real-estate", nameAr: "عقارات", icon: "building-2", noCondition: true, fields: [deal, area, deed],
    children: [
      { id: "apartments", nameAr: "شقق", fields: home },
      { id: "houses", nameAr: "بيوت وفلل", fields: home },
      { id: "land", nameAr: "أراضٍ", fields: [deal, area, landUse, deed] },
      { id: "farms", nameAr: "مزارع" },
      { id: "shops", nameAr: "محلات تجارية" },
      { id: "offices", nameAr: "مكاتب وعيادات" },
      { id: "warehouses", nameAr: "مستودعات ومعامل" },
    ],
  },
  {
    id: "vehicles", nameAr: "سيارات ومركبات", icon: "car", fields: vehicle,
    children: [
      { id: "cars", nameAr: "سيارات", fields: car },
      { id: "motorcycles", nameAr: "دراجات نارية" },
      { id: "trucks", nameAr: "شاحنات وفانات" },
      { id: "heavy", nameAr: "آليات ثقيلة وزراعية" },
      { id: "auto-parts", nameAr: "قطع غيار وإكسسوارات", fields: [] },
      { id: "bicycles", nameAr: "دراجات هوائية", fields: [] },
    ],
  },
  {
    id: "phones", nameAr: "موبايلات", icon: "smartphone",
    fields: [
      { key: "brand", label: "الماركة", type: "select", options: ["آبل", "سامسونج", "شاومي", "هواوي", "أونر", "أوبو", "ريلمي", "إنفينكس", "تكنو", "غير ذلك"], filter: true, card: true },
      { key: "storage", label: "التخزين", type: "select", options: ["32GB", "64GB", "128GB", "256GB", "512GB", "1TB"], filter: true, card: true },
    ],
    children: [
      { id: "smartphones", nameAr: "هواتف ذكية" },
      { id: "tablets", nameAr: "أجهزة لوحية" },
      { id: "wearables", nameAr: "ساعات ذكية", fields: [] },
      { id: "phone-accessories", nameAr: "إكسسوارات", fields: [] },
      { id: "numbers", nameAr: "أرقام مميزة", fields: [] },
    ],
  },
  {
    id: "electronics", nameAr: "إلكترونيات", icon: "laptop",
    children: [
      { id: "laptops", nameAr: "لابتوبات" }, { id: "computers", nameAr: "كمبيوترات وقطعها" },
      { id: "tvs", nameAr: "شاشات وتلفزيونات" }, { id: "gaming", nameAr: "ألعاب فيديو" },
      { id: "cameras", nameAr: "كاميرات" }, { id: "audio", nameAr: "صوتيات" },
    ],
  },
  {
    id: "appliances", nameAr: "أجهزة كهربائية", icon: "refrigerator",
    children: [
      { id: "fridges", nameAr: "برادات وجمّادات" }, { id: "washers", nameAr: "غسالات" },
      { id: "ovens", nameAr: "أفران وميكروويف" }, { id: "ac", nameAr: "مكيفات وتدفئة" },
      { id: "small-appliances", nameAr: "أجهزة منزلية صغيرة" },
    ],
  },
  {
    id: "energy", nameAr: "طاقة شمسية ومولدات", icon: "sun",
    children: [
      { id: "solar-panels", nameAr: "ألواح شمسية" }, { id: "batteries", nameAr: "بطاريات" },
      { id: "inverters", nameAr: "إنفرترات" }, { id: "generators", nameAr: "مولدات" },
    ],
  },
  {
    id: "furniture", nameAr: "أثاث ومنزل", icon: "sofa",
    children: [
      { id: "living", nameAr: "غرف جلوس" }, { id: "bedrooms", nameAr: "غرف نوم" },
      { id: "kitchen", nameAr: "مطابخ وأدواتها" }, { id: "decor", nameAr: "ديكور وسجاد" },
      { id: "garden", nameAr: "حدائق" },
    ],
  },
  {
    id: "tools", nameAr: "عدد وأدوات", icon: "wrench",
    children: [
      { id: "power-tools", nameAr: "عدد كهربائية" }, { id: "hand-tools", nameAr: "عدد يدوية" },
      { id: "building-materials", nameAr: "مواد بناء" }, { id: "industrial", nameAr: "معدات صناعية" },
    ],
  },
  {
    id: "fashion", nameAr: "أزياء وجمال", icon: "shirt",
    children: [
      { id: "women", nameAr: "نسائي" }, { id: "men", nameAr: "رجالي" }, { id: "shoes-bags", nameAr: "أحذية وحقائب" },
      { id: "watches-jewelry", nameAr: "ساعات ومجوهرات" }, { id: "beauty", nameAr: "عناية وتجميل" },
    ],
  },
  {
    id: "kids", nameAr: "أطفال", icon: "baby",
    children: [
      { id: "toys", nameAr: "ألعاب" }, { id: "kids-clothes", nameAr: "ملابس أطفال" }, { id: "strollers", nameAr: "عربات وأسرّة" },
    ],
  },
  {
    id: "animals", nameAr: "حيوانات", icon: "paw-print", noCondition: true,
    children: [
      { id: "livestock", nameAr: "مواشٍ" }, { id: "birds", nameAr: "طيور ودواجن" },
      { id: "pets", nameAr: "حيوانات أليفة" }, { id: "animal-supplies", nameAr: "مستلزمات" },
    ],
  },
  {
    id: "hobbies", nameAr: "كتب وهوايات", icon: "book-open",
    children: [
      { id: "books", nameAr: "كتب" }, { id: "sports", nameAr: "رياضة" },
      { id: "music", nameAr: "آلات موسيقية" }, { id: "collectibles", nameAr: "تحف ومقتنيات" },
    ],
  },
  {
    id: "services", nameAr: "خدمات", icon: "handshake", noCondition: true,
    children: [
      { id: "maintenance", nameAr: "صيانة" }, { id: "transport", nameAr: "نقل" }, { id: "lessons", nameAr: "دروس" },
      { id: "business-services", nameAr: "خدمات أعمال" }, { id: "events", nameAr: "حفلات ومناسبات" },
    ],
  },
  {
    id: "other", nameAr: "أخرى", icon: "package", children: [{ id: "misc", nameAr: "متفرقات" }],
  },
];

/** الأسعار بالليرة الجديدة (بعد حذف صفرين في يناير 2026). */
export const CURRENCIES = { SYP: { label: "ل.س", hint: "ليرة سورية جديدة" }, USD: { label: "$", hint: "دولار" } } as const;
export const PRICE_TYPES = { fixed: "سعر ثابت", negotiable: "قابل للتفاوض", exchange: "متاح للمبادلة", free: "متاح مجانًا", contact: "السعر عند التواصل" } as const;
export const CONDITIONS = { new: "جديد", like_new: "كالجديد", good: "مستعمل بحالة جيدة", fair: "مستعمل", parts: "يحتاج إصلاحًا" } as const;
export const LISTING_STATUS = { active: "متاح", sold: "لم يعد متاحًا", hidden: "مخفي", pending: "قيد المراجعة", rejected: "مرفوض" } as const;
export const REPORT_REASONS = { scam: "احتيال أو نصب", prohibited: "سلعة ممنوعة", duplicate: "إعلان مكرر", wrong: "معلومات غير صحيحة", offensive: "محتوى مسيء", sold: "لم يعد متاحًا", other: "سبب آخر" } as const;
export const SORTS = { newest: "الأحدث", views: "الأكثر مشاهدة", price_asc: "الأقل سعرًا", price_desc: "الأعلى سعرًا" } as const;

export type Currency = keyof typeof CURRENCIES;
export type PriceType = keyof typeof PRICE_TYPES;
export type Condition = keyof typeof CONDITIONS;
export type ListingStatus = keyof typeof LISTING_STATUS;
export type ReportReason = keyof typeof REPORT_REASONS;
export type Sort = keyof typeof SORTS;

export const LIMITS = { photos: 10, title: 80, description: 5000, message: 2000 } as const;
