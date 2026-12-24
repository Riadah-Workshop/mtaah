import { describe, expect, it } from "vitest";
import { countListings, formatPrice, normalizeArabic, timeAgo } from "@shared/format";

describe("الصياغة العربية", () => {
  it("توحّد الهمزات والتاء والتشكيل والأرقام", () => {
    expect(normalizeArabic("أَراضٍ زراعيّة ٢٠٢٥")).toBe("اراض زراعيه 2025");
    expect(normalizeArabic("مبنى")).toBe(normalizeArabic("مبني"));
  });
  it("تصرّف العدد مع المعدود", () => {
    expect([0, 1, 2, 3, 11, 100, 103].map(countListings)).toEqual(["لا إعلانات", "إعلان واحد", "إعلانان", "3 إعلانات", "11 إعلانًا", "100 إعلان", "103 إعلانات"]);
  });
  it("تعرض السعر حسب نوعه", () => {
    expect(formatPrice({ priceType: "fixed", price: 1250000, currency: "SYP" })).toBe("1,250,000 ل.س");
    expect(formatPrice({ priceType: "free", price: null, currency: "SYP" })).toBe("متاح مجانًا");
    expect(formatPrice({ priceType: "exchange", price: null, currency: "USD" })).toBe("متاح للمبادلة");
  });
  it("تصف الوقت المنقضي", () => {
    const now = Date.parse("2026-12-24T12:00:00Z");
    expect(timeAgo("2026-12-24T11:59:40Z", now)).toBe("الآن");
    expect(timeAgo("2026-12-24T10:00:00Z", now)).toBe("منذ ساعتين");
    expect(timeAgo("2026-12-19T12:00:00Z", now)).toBe("منذ 5 أيام");
  });
});
