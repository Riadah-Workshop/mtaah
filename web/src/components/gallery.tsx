"use client";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Photo } from "@shared/types";

export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [at, setAt] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const full = useRef<HTMLDialogElement>(null);
  const go = (i: number) => {
    const n = (i + photos.length) % photos.length;
    setAt(n);
    strip.current?.children[n]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  };
  const arrow = "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75";
  const arrows = photos.length > 1 && (
    <>
      <button type="button" onClick={() => go(at - 1)} aria-label="الصورة السابقة" className={`${arrow} start-3`}><ChevronRight /></button>
      <button type="button" onClick={() => go(at + 1)} aria-label="الصورة التالية" className={`${arrow} end-3`}><ChevronLeft /></button>
    </>
  );
  return (
    <div>
      <div className="relative overflow-hidden bg-deep md:rounded-3xl">
        <div
          ref={strip} tabIndex={0} role="group" aria-label="صور الإعلان" className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:aspect-[16/10]"
          onScroll={(e) => { const el = e.currentTarget; const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth); if (i !== at) setAt(i); }}
        >
          {photos.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.id} src={p.url} width={p.width} height={p.height} alt={`${title}، صورة ${i + 1}`} loading={i ? "lazy" : "eager"} className="size-full flex-none snap-center object-contain" />
          ))}
        </div>
        {arrows}
        {photos.length > 1 && <span className="absolute bottom-3 start-3 rounded-full bg-black/60 px-3 text-sm font-semibold text-white">{at + 1} من {photos.length}</span>}
        <button type="button" onClick={() => full.current?.showModal()} aria-label="عرض الصورة كاملة" className="absolute end-3 top-3 grid size-11 place-items-center rounded-full bg-black/55 text-white"><Expand className="size-5" /></button>
      </div>
      {photos.length > 1 && (
        <ul className="rail mx-0 mt-2 px-1">
          {photos.map((p, i) => (
            <li key={p.id}>
              <button type="button" onClick={() => go(i)} aria-label={`الصورة ${i + 1}`} aria-current={i === at} className={`block size-16 overflow-hidden rounded-xl border-2 ${i === at ? "border-brand" : "border-transparent opacity-75"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog ref={full} aria-label="عرض الصور" onKeyDown={(e) => { if (e.key === "ArrowLeft") go(at + 1); if (e.key === "ArrowRight") go(at - 1); }} className="on-deep m-0 h-dvh max-h-none w-screen max-w-none bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[at].url} alt={`${title}، صورة ${at + 1}`} loading="lazy" className="size-full object-contain" />
        {arrows}
        <button type="button" onClick={() => full.current?.close()} aria-label="إغلاق" className="absolute end-3 top-3 grid size-11 place-items-center rounded-full bg-white/20 text-white"><X /></button>
      </dialog>
    </div>
  );
}
