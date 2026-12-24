"use client";
import { Eye, EyeOff, Pencil, RotateCcw, Tag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ListingStatus } from "@shared/catalog";
import { api, useAction } from "@/lib/client";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { FieldError } from "./ui";

export function OwnerActions({ id, title, status, after }: { id: number; title: string; status: ListingStatus; after?: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const { busy, error, run } = useAction();
  const set = (next: "active" | "sold" | "hidden", done: string) => run(() => api(`/listings/${id}/status`, "POST", { status: next }), () => { toast(done); router.refresh(); });
  const small = "btn btn-line min-h-11 px-3 text-sm";
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "rejected" && <Link href={`/post?edit=${id}`} className={small}><Pencil className="size-4" aria-hidden />تعديل</Link>}
      {status === "active" && <button type="button" disabled={busy} className={small} onClick={() => set("sold", "أصبح إعلانك «لم يعد متاحًا»")}><Tag className="size-4" aria-hidden />تم البيع</button>}
      {status === "active" && <button type="button" disabled={busy} className={small} onClick={() => set("hidden", "أُخفي إعلانك")}><EyeOff className="size-4" aria-hidden />إخفاء</button>}
      {status === "sold" && <button type="button" disabled={busy} className={small} onClick={() => set("active", "إعلانك متاح من جديد")}><RotateCcw className="size-4" aria-hidden />ما زال متاحًا</button>}
      {status === "hidden" && <button type="button" disabled={busy} className={small} onClick={() => set("active", "إعلانك متاح من جديد")}><Eye className="size-4" aria-hidden />إظهار</button>}
      <button type="button" className="btn btn-bad min-h-11 px-3 text-sm" onClick={() => setAsking(true)}><Trash2 className="size-4" aria-hidden />حذف</button>
      {error && <FieldError>{error.message}</FieldError>}
      <Sheet open={asking} onClose={() => setAsking(false)} title="حذف الإعلان؟">
        <p>سيُحذف «{title}» وصوره ومحادثاته نهائيًا. إن بعت السلعة فاختر «تم البيع» لتبقى المحادثات.</p>
        <div className="mt-5 flex gap-2">
          <button type="button" disabled={busy} className="btn btn-bad flex-1" onClick={() => run(() => api(`/listings/${id}`, "DELETE"), () => { setAsking(false); toast("حُذف الإعلان"); if (after) router.push(after); else router.refresh(); })}>حذف نهائيًا</button>
          <button type="button" className="btn btn-line flex-1" onClick={() => setAsking(false)}>تراجع</button>
        </div>
      </Sheet>
    </div>
  );
}
