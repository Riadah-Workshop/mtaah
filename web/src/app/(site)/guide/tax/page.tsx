import { GuideHead, GuideNote } from "@/components/guide";
import { GuideTax } from "@/components/guide-tax";

export const metadata = { title: "حاسبة ضريبة بيع العقار", description: "تقدير ضريبة البيوع العقارية ورسم التسجيل في سوريا وفق القانون 15 لعام 2021.", alternates: { canonical: "/guide/tax" } };

export default function TaxPage() {
  return (
    <div className="wrap max-w-3xl space-y-5 pt-8 md:pt-12">
      <GuideHead title="حاسبة ضريبة البيع" text="تُحسب الضريبة على القيمة الرائجة التي تحددها المالية، لا على سعر العقد." />
      <GuideTax />
      <GuideNote />
    </div>
  );
}
