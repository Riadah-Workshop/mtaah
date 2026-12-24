"use client";
import { Ban, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useAction } from "@/lib/client";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { FieldError } from "./ui";

export function BlockButton({ id, blocked, compact }: { id: string; blocked: boolean; compact?: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  return (
    <>
      <button type="button" disabled={busy} className={`btn btn-line ${compact ? "px-3 text-sm" : ""}`} onClick={() => run(() => api(`/users/${id}/block`, blocked ? "DELETE" : "PUT"), () => { toast(blocked ? "رُفع الحظر" : "حُظر المستخدم. لن ترى إعلاناته ولن يستطيع مراسلتك."); router.refresh(); })}>
        <Ban className="size-5" aria-hidden /><span className={compact ? "max-md:sr-only" : ""}>{blocked ? "رفع الحظر" : "حظر"}</span>
      </button>
      {error && <FieldError>{error.message}</FieldError>}
    </>
  );
}

export function ReviewButton({ sellerId, compact }: { sellerId: string; compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const { busy, error, run } = useAction();
  return (
    <>
      <button type="button" className={`btn btn-soft ${compact ? "px-3 text-sm" : ""}`} onClick={() => setOpen(true)}><Star className="size-5" aria-hidden /><span className={compact ? "max-md:sr-only" : ""}>قيّم البائع</span></button>
      <Sheet open={open} onClose={() => setOpen(false)} title="كيف كان تعاملك مع البائع؟">
        <form onSubmit={(e) => { e.preventDefault(); void run(() => api(`/users/${sellerId}/review`, "POST", { rating, comment }), () => { setOpen(false); toast("شكرًا، نُشر تقييمك"); router.refresh(); }); }}>
          <div role="radiogroup" aria-label="التقييم" className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} من 5`} onClick={() => setRating(n)} className={`size-12 text-4xl leading-none ${n <= rating ? "text-warn" : "text-field"}`}>★</button>)}
          </div>
          <label className="mt-3 block font-semibold">تعليق (اختياري)<textarea rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} className="input mt-1 font-normal" /></label>
          {error && <FieldError>{error.message}</FieldError>}
          <button disabled={busy} className="btn btn-fill mt-4 w-full">نشر التقييم</button>
        </form>
      </Sheet>
    </>
  );
}
