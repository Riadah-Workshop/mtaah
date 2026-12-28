import { GuideHead, GuideNote } from "@/components/guide";
import { GuideValue } from "@/components/guide-value";
import { flat } from "@/lib/query";
import { placeChain } from "@/server/catalog";
import { VALUE_TYPES } from "@shared/property-money";

export const metadata = { title: "سعر العقار في منطقتك", description: "سعر متر الشقق والمحلات والأراضي ودونم الأرض الزراعية في مناطق سوريا، من الإعلانات المعروضة.", alternates: { canonical: "/guide/value" } };

export default async function ValuePage({ searchParams }: PageProps<"/guide/value">) {
  const { type = "", place } = flat(await searchParams);
  const found = place ? (await placeChain(place)).at(-1) : undefined;
  return (
    <div className="wrap max-w-3xl space-y-5 pt-8 md:pt-12">
      <GuideHead title="سعر العقار في منطقتك" text="نحسبه من إعلانات البيع في متاح، ولا نخلط بين أنواع العقار ولا بين الليرة والدولار." />
      <GuideValue initialType={Object.hasOwn(VALUE_TYPES, type) ? type : "apartments"} initialPlace={found ? { id: found.id, name: found.nameAr } : null} />
      <GuideNote />
    </div>
  );
}
