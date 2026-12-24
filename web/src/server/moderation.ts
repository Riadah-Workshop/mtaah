import { normalizeArabic } from "@shared/format";

/** كلمات تحوّل الإعلان إلى مراجعة بشرية قبل ظهوره. لا ترفض الإعلان آليًا. */
const SUSPECT = [
  "سلاح", "اسلحة", "مسدس", "بندقية", "كلاشنكوف", "روسية كلاشن", "ذخيرة", "رصاص حي", "قنبلة", "متفجرات",
  "حشيش", "كبتاجون", "مخدرات", "ترامادول", "كوكائين", "هيروين",
  "جواز سفر", "فيزا مضمونة", "شهادة مزورة", "تزوير", "عملة مزورة", "كلية للبيع", "بيع كلية", "بيع اعضاء", "اثار للبيع", "لقى اثرية",
].map(normalizeArabic);

export function needsReview(text: string): boolean {
  const hay = ` ${normalizeArabic(text)} `;
  return SUSPECT.some((w) => hay.includes(` ${w} `) || hay.includes(` ال${w} `) || hay.includes(` و${w} `));
}
