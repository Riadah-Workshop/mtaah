"use client";
import { ArrowRight, CircleAlert, CircleCheck, OctagonAlert, RotateCcw, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { checkProperty, firstUnanswered, LEVELS, questionsFor, resultText, toggleAnswer, type Answers, type Level } from "@shared/property-check";
import { SourceLinks } from "./guide";
import { toast } from "./toast";

const LOOK: Record<Level, { box: string; text: string; Icon: typeof CircleCheck }> = {
  stop: { box: "bg-bad-soft", text: "text-bad", Icon: OctagonAlert },
  fix: { box: "bg-warn-soft", text: "text-warn", Icon: CircleAlert },
  clear: { box: "bg-ok-soft", text: "text-ok", Icon: CircleCheck },
};

/** سؤال واحد في كل مرة. الأجوبة تبقى في ذاكرة الصفحة ولا تُرسل ولا تُحفظ. */
export function GuideCheck({ preset }: { preset: Answers }) {
  const [answers, setAnswers] = useState<Answers>(preset);
  const [at, setAt] = useState<string | null>(() => firstUnanswered(preset)?.id ?? null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const questions = questionsFor(answers);
  const index = questions.findIndex((q) => q.id === at);
  const q = questions[index];

  // قارئ الشاشة يحتاج أن ينتقل التركيز إلى السؤال الجديد
  useEffect(() => { if (moved.current) heading.current?.focus(); }, [at]);
  const go = (id: string | null) => { moved.current = true; setAt(id); };
  const next = (a: Answers) => go(firstUnanswered(a)?.id ?? null);
  const restart = () => { setAnswers({}); go("role"); };

  if (!q) {
    const r = checkProperty(answers);
    const { box, text, Icon } = LOOK[r.level];
    const share = async () => {
      const body = resultText(r);
      if (navigator.share) return void navigator.share({ text: body }).catch(() => {});
      await navigator.clipboard.writeText(body).then(() => toast("نُسخت النتيجة"), () => toast("تعذر النسخ من هذا المتصفح"));
    };
    return (
      <div className="space-y-5">
        <section className={`flex gap-4 rounded-3xl p-5 md:p-6 ${box}`}>
          <Icon className={`size-9 shrink-0 ${text}`} aria-hidden />
          <div><h2 ref={heading} tabIndex={-1} className={`text-xl outline-none md:text-2xl ${text}`}>{LEVELS[r.level].title}</h2><p>{LEVELS[r.level].text}</p></div>
        </section>
        {r.findings.length > 0 && (
          <ol className="space-y-3">
            {r.findings.map((f) => (
              <li key={f.id} className="card space-y-2 p-5">
                <p><span className={`tag ${LOOK[f.level].box} ${LOOK[f.level].text}`}>{f.level === "stop" ? "يوقف الدفع" : "يحتاج حلًا"}</span></p>
                <h3 className="text-lg">{f.title}</h3>
                <p>{f.why}</p>
                <p><strong>ما العمل؟</strong> {f.do}</p>
                <SourceLinks ids={f.sources} />
              </li>
            ))}
          </ol>
        )}
        <section className="card p-5">
          <h3 className="mb-2 text-lg">خطواتك التالية</h3>
          <ol className="list-decimal space-y-1.5 ps-5 marker:font-semibold marker:text-brand">{r.next.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={share} className="btn btn-fill"><Share2 className="size-5" aria-hidden />شارك النتيجة</button>
          <button type="button" onClick={() => go(questions.at(-1)!.id)} className="btn btn-line"><ArrowRight className="size-5" aria-hidden />عدّل أجوبتك</button>
          <button type="button" onClick={restart} className="btn btn-line"><RotateCcw className="size-5" aria-hidden />فحص جديد</button>
        </div>
      </div>
    );
  }

  const picked = answers[q.id] ?? [];
  const pick = (value: string) => {
    const a = { ...answers, [q.id]: toggleAnswer(q, picked, value) };
    setAnswers(a);
    if (!q.multi) next(a);
  };
  return (
    <section className="card p-5 md:p-7">
      <div className="mb-5 flex items-center gap-3 text-sm text-muted">
        <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-fill transition-[width]" style={{ width: `${(index / questions.length) * 100}%` }} /></div>
        <span>السؤال {index + 1} من {questions.length}</span>
      </div>
      <h2 ref={heading} tabIndex={-1} id="question" className="text-xl outline-none md:text-2xl">{q.title}</h2>
      {q.hint && <p id="hint" className="mt-1 text-muted">{q.hint}</p>}
      <div role="group" aria-labelledby="question" aria-describedby={q.hint ? "hint" : undefined} className={`mt-5 grid gap-2.5 ${q.options.length > 5 ? "grid-cols-2 md:grid-cols-3" : "md:grid-cols-2"}`}>
        {q.options.map(([v, label]) => <button key={v} type="button" aria-pressed={picked.includes(v)} onClick={() => pick(v)} className="btn btn-line min-h-13 justify-start text-start whitespace-normal aria-pressed:border-brand aria-pressed:bg-soft aria-pressed:text-brand">{label}</button>)}
      </div>
      <div className="mt-6 flex justify-between gap-2">
        {index > 0 ? <button type="button" onClick={() => go(questions[index - 1].id)} className="btn btn-line"><ArrowRight className="size-5" aria-hidden />السابق</button> : <span />}
        {(q.multi || picked.length > 0) && <button type="button" disabled={!picked.length} onClick={() => go(questions[index + 1]?.id ?? null)} className="btn btn-fill">{questions[index + 1] ? "التالي" : "أظهر النتيجة"}</button>}
      </div>
    </section>
  );
}
