import { GuideHead, GuideNote } from "@/components/guide";
import { GuideCheck } from "@/components/guide-check";
import { presetAnswers } from "@shared/property-check";

export const metadata = { title: "فحص أوراق العقار", description: "أجب عن أسئلة قصيرة عن الطابو أو الوكالة أو حكم المحكمة أو العقد القطعي، وتعرف ما يمنع البيع وفق القانون السوري.", alternates: { canonical: "/guide/check" } };

export default async function CheckPage({ searchParams }: PageProps<"/guide/check">) {
  return (
    <div className="wrap max-w-3xl space-y-5 pt-8 md:pt-12">
      <GuideHead title="فحص أوراق العقار" text="ضع الوثيقة أمامك وأجب عما هو مكتوب فيها. أجوبتك تبقى على جهازك ولا نطلب صورًا." />
      <GuideCheck preset={presetAnswers(await searchParams)} />
      <GuideNote />
    </div>
  );
}
