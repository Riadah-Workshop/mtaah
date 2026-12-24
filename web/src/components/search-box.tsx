"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { searchHref } from "@/lib/query";
import { PlacePicker, type PickedPlace } from "./place-picker";

export function SearchBox({ query = {}, place: initial = null }: { query?: Record<string, string>; place?: PickedPlace | null }) {
  const router = useRouter();
  const [q, setQ] = useState(query.q ?? "");
  const [place, setPlace] = useState(initial);
  const go = (p: PickedPlace | null) => router.push(searchHref({ ...query, q, place: p?.id }));
  return (
    <form role="search" action="/search" onSubmit={(e) => { e.preventDefault(); go(place); }} className="flex flex-col gap-2 rounded-3xl bg-surface p-2 text-ink shadow-card md:flex-row md:items-center">
      <label className="relative flex-1">
        <span className="sr-only">ابحث عن سلعة</span>
        <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-muted" aria-hidden />
        <input name="q" type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="سيارة، شقة، براد، موبايل…" className="input border-transparent ps-11" />
      </label>
      <div className="flex gap-2">
        <PlacePicker anywhere value={place} onChange={(p) => { setPlace(p); if (Object.keys(query).length) go(p); }} className="input border-transparent bg-soft md:w-52" />
        <button className="btn btn-fill shrink-0">بحث</button>
      </div>
    </form>
  );
}
