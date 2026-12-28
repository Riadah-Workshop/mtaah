import { ExternalLink, Info } from "lucide-react";
import Link from "next/link";
import { REVIEW, SOURCES, type SourceId } from "@shared/property-sources";

/** تنبيه ثابت في كل صفحات المرشد */
export const GuideNote = () => (
  <p className="flex gap-3 rounded-2xl bg-warn-soft p-4 text-sm">
    <Info className="size-5 shrink-0 text-warn" aria-hidden />
    <span>
      معلومات عامة وليست استشارة قانونية، ولا تؤكد ملكية أي عقار. آخر مراجعة للمصادر <time dateTime={REVIEW.date} dir="ltr">{REVIEW.date}</time>
      {REVIEW.lawyer ? `، وراجعها ${REVIEW.lawyer}.` : "، ولم يراجعها محامٍ بعد."}
    </span>
  </p>
);

export function SourceLinks({ ids }: { ids: readonly SourceId[] }) {
  if (!ids.length) return <p className="text-sm text-muted">نصيحة عملية، بلا نص قانوني محدد.</p>;
  return (
    <ul aria-label="المصادر" className="flex flex-wrap gap-x-4 text-sm">
      {ids.map((id) => (
        <li key={id}><a href={SOURCES[id].url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 py-1">{SOURCES[id].title}<ExternalLink className="size-3.5 shrink-0" aria-hidden /><span className="sr-only"> (يفتح في نافذة جديدة)</span></a></li>
      ))}
    </ul>
  );
}

export function GuideHead({ title, text }: { title: string; text: string }) {
  return (
    <header className="mb-6">
      <Link href="/guide" className="link inline-block py-1 text-sm">المرشد العقاري</Link>
      <h1 className="text-3xl md:text-4xl">{title}</h1>
      <p className="mt-1 text-muted">{text}</p>
    </header>
  );
}
