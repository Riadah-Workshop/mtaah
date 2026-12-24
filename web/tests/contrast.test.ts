import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import brand from "../../brand/colors.json";

const read = (p: string) => readFileSync(path.join(import.meta.dirname, p), "utf8");
const css = read("../src/app/globals.css");
const mobile = read("../../mobile/src/lib/theme.ts");

type Palette = Record<string, string>;
const cssVars = (block: string): Palette => Object.fromEntries([...block.matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const [light, dark, autoDark] = css.split(/:root/).map((b) => cssVars(b.split("}")[0])).filter((b) => b.bg);
const tsVars = (start: string): Palette => Object.fromEntries([...mobile.split(start)[1].split("};")[0].matchAll(/"?([a-z-]+)"?: "(#[0-9a-f]{6})"/g)].map((m) => [m[1], m[2]]));

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const TEXT = [
  ...["bg", "surface", "soft"].flatMap((b) => ["ink", "muted", "brand"].map((f) => [f, b])),
  ["ok", "ok-soft"], ["warn", "warn-soft"], ["bad", "bad-soft"], ["ink", "warn-soft"], ["brand", "warn-soft"], ["warn", "surface"], ["bad", "surface"], ["surface", "bad"], ["bg", "ink"], ["accent", "deep"],
];

describe("الألوان وفق WCAG 2.2 AA", () => {
  it("الوضع الداكن اليدوي والتلقائي متطابقان، والتطبيق مطابق للموقع", () => {
    const [appLight, appDark] = [tsVars("LIGHT = "), tsVars("DARK: Colors = ")];
    expect(autoDark).toEqual(dark);
    expect(Object.keys(appLight)).toHaveLength(17);
    expect(light).toMatchObject(appLight);
    expect(dark).toMatchObject(appDark);
  });
  it("مأخوذة من ألوان الهوية", () => {
    const up = (list: string[]) => list.map((x) => x.toUpperCase());
    expect(up([light.brand, light.deep, light.soft, light.accent, dark.brand])).toEqual(up([brand.primary, brand.dark, brand.light, brand.accent, brand.primaryOnDark]));
  });
  it.each([["الفاتح", light], ["الداكن", dark]])("%s: النص 4.5 فأكثر، وحدود الحقول 3 فأكثر", (_, p) => {
    const low = TEXT.map(([f, b]) => ({ pair: `${f} على ${b}`, ratio: ratio(p[f], p[b]) })).filter((x) => x.ratio < 4.5);
    expect(low).toEqual([]);
    expect(ratio("#ffffff", p.fill)).toBeGreaterThanOrEqual(4.5);
    expect(ratio("#ffffff", p["fill-hover"])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(p.field, p.surface)).toBeGreaterThanOrEqual(3);
    expect(ratio(p.field, p.bg)).toBeGreaterThanOrEqual(3);
  });
});
