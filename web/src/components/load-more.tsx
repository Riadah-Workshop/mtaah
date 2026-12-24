"use client";
import { useState } from "react";
import type { ListingCard as Card, Page } from "@shared/types";
import { api, useAction } from "@/lib/client";
import { searchHref } from "@/lib/query";
import { ListingCard } from "./listing-card";

/** يكمل القائمة التي بدأها الخادم؛ يوضع داخل الشبكة نفسها */
export function LoadMore({ query, cursor }: { query: Record<string, string>; cursor: string | null }) {
  const [items, setItems] = useState<Card[]>([]);
  const [next, setNext] = useState(cursor);
  const { busy, error, run } = useAction();
  const load = () => next && run(() => api<Page<Card>>(searchHref({ ...query, cursor: next }, "/listings")), (p) => {
    setItems((old) => [...old, ...p.items.filter((x) => !old.some((y) => y.id === x.id))]);
    setNext(p.nextCursor);
  });
  return (
    <>
      {items.map((l) => <ListingCard key={l.id} listing={l} />)}
      {next && (
        <div className="col-span-full flex flex-col items-center gap-2 pt-4">
          <button type="button" onClick={load} disabled={busy} className="btn btn-line min-w-48">{busy ? "جارٍ التحميل…" : "عرض المزيد"}</button>
          {error && <p role="alert" className="text-bad">{error.message}</p>}
        </div>
      )}
    </>
  );
}
