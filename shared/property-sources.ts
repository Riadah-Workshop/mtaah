/**
 * مصادر المرشد العقاري. كل قاعدة في property-check.ts وproperty-guide.ts تشير
 * إلى مفتاح من هنا، فلا يظهر للمستخدم حكم قانوني بلا مرجع.
 * عند مراجعة القواعد غيّر REVIEW، ولا تكتب اسم محامٍ قبل أن يراجعها فعلًا.
 */
export const REVIEW: { date: string; lawyer: string | null } = { date: "2026-12-28", lawyer: null };

const syriaReport = "https://hlp.syria-report.com/%D8%AD%D9%82%D9%88%D9%82-%D8%A7%D9%84%D8%B3%D9%83%D9%86-%D9%88%D8%A7%D9%84%D8%A3%D8%B1%D8%A7%D8%B6%D9%8A-%D9%88%D8%A7%D9%84%D9%85%D9%85%D8%AA%D9%84%D9%83%D8%A7%D8%AA";

export const SOURCES = {
  civil825: { title: "القانون المدني، المادة 825", url: "https://www.enabbaladi.net/426475/" },
  registry: { title: "قرار السجل العقاري 188 لعام 1926", url: "https://www.mohamah.net/law/?p=54836" },
  tabu: { title: "سند التمليك الدائم (الطابو الأخضر)", url: "https://www.enabbaladi.net/392854/" },
  tempDeed: { title: "سند التمليك المؤقت", url: "https://www.enabbaladi.net/392857/" },
  judgment: { title: "تثبيت البيع بحكم قضائي", url: "https://www.enabbaladi.net/398246/" },
  lawsuitMark: { title: "إشارة الدعوى على صحيفة العقار", url: "https://www.enabbaladi.net/407605/" },
  poa: { title: "دور وكالة الكاتب بالعدل في نقل الملكية", url: `${syriaReport}/%D9%85%D9%81%D8%AA%D8%A7%D8%AD-%D8%AF%D9%88%D8%B1-%D9%88%D9%83%D8%A7%D9%84%D8%A9-%D8%A7%D9%84%D9%83%D8%A7%D8%AA%D8%A8-%D8%A8%D8%A7%D9%84%D8%B9%D8%AF%D9%84-%D9%81%D9%8A-%D9%86%D9%82%D9%84-%D8%A7%D9%84/` },
  noObjection: { title: "وثيقة «لا مانع» لنقل الملكية", url: "https://www.alaraby.co.uk/supplements/%D8%A7%D9%84%D9%84%D8%A7%D9%85%D8%A7%D9%86%D8%B9-%D8%AA%D8%B9%D8%B1%D9%82%D9%84-%D9%86%D9%82%D9%84-%D8%A7%D9%84%D9%85%D9%84%D9%83%D9%8A%D8%A7%D8%AA-%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D9%8A%D8%A9" },
  salesTax: { title: "القانون 15 لعام 2021، ضريبة البيوع العقارية", url: "https://hlp.syria-report.com/hlp/after-assad-security-approvals-remain-an-obstacle-to-hlp-transactions/" },
  fees: { title: "رسوم نقل الملكية وضرائبها", url: "https://leshlaproperties.com/guides/fees-and-taxes/" },
  resumed: { title: "استئناف نقل الملكية وإلغاء الإيداع المصرفي، آب 2025", url: "https://sfuturem.org/2025/08/transferring-real-estate-ownership-in-syria-and-canceling-the-bank-deposit-requirement/" },
  extract: { title: "بيان القيد العقاري إلكترونيًا، آذار 2026", url: "https://sana.sy/governorates/2433432/" },
  extractGuide: { title: "دليل بيان القيد العقاري وإشاراته", url: "https://www.kasioon.com/guides/property-record-syria" },
  inspection: { title: "تعميم وزارة العدل 18 لعام 2026", url: "https://963media.com/archives/66934" },
  suwayda: { title: "وقف دعاوى البيوع والوكالات في السويداء، أيار 2026", url: "https://www.enabbaladi.net/809139/" },
  border: { title: "المرسوم 43 لعام 2011، المناطق الحدودية", url: "https://www.mohamah.net/law/?p=173060" },
  reclaimed: { title: "القانون 3 لعام 1984، المادة 12", url: "https://faolex.fao.org/docs/pdf/syr149362.pdf" },
  foreigners: { title: "القانون 11 لعام 2011، تملك غير السوريين", url: "https://www.alaaedlaw.com/en/insights/buying-real-estate-in-syria" },
  fraud: { title: "أساليب الاحتيال في سوق دمشق العقاري", url: "https://www.syria.tv/%D8%B9%D9%82%D8%A7%D8%B1%D9%83-%D9%82%D8%AF-%D9%8A%D9%8F%D8%A8%D8%A7%D8%B9-%D9%85%D9%86-%D8%AF%D9%88%D9%86-%D8%B9%D9%84%D9%85%D9%83-%D8%B9%D9%85%D9%84%D9%8A%D8%A7%D8%AA-%D8%A7%D8%AD%D8%AA%D9%8A%D8%A7%D9%84-%D8%AA%D9%87%D8%B2-%D8%B3%D9%88%D9%82-%D8%AF%D9%85%D8%B4%D9%82-%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D9%8A" },
  prices: { title: "وسيط أسعار الشقق المعروضة، إمتلاك", url: "https://www.imtilak.sy/ar/articles/real-estate-prices-syria" },
} as const;

export type SourceId = keyof typeof SOURCES;
