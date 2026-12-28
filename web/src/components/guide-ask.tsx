"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { askGuide, TOPICS } from "@shared/property-guide";
import { SourceLinks } from "./guide";

export function GuideAsk() {
  const [q, setQ] = useState("");
  const asked = q.trim().length > 2;
  const found = asked ? askGuide(q) : TOPICS;
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">اكتب سؤالك</span>
        <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} className="input ps-11" placeholder="مثال: هل تكفي الوكالة لنقل الملكية؟" />
      </label>
      <p role="status" className="sr-only">{asked ? `عدد الأجوبة: ${found.length}` : ""}</p>
      {asked && !found.length && <p className="card mt-3 p-5">لا أعرف جواب هذا السؤال، ولن أخمّن في أمر قانوني. جرّب كلمات أخرى، أو اسأل محاميًا أو مديرية المصالح العقارية.</p>}
      <div className={`mt-3 grid items-start gap-2 ${asked ? "" : "md:grid-cols-2"}`}>
        {found.map((t, i) => (
          <details key={`${asked}-${t.id}`} open={asked && i === 0} className="card group px-5 py-1">
            <summary className="flex min-h-12 items-center font-semibold">{t.q}</summary>
            <div className="space-y-2 pb-4"><p>{t.a}</p><SourceLinks ids={t.sources} /></div>
          </details>
        ))}
      </div>
    </div>
  );
}
