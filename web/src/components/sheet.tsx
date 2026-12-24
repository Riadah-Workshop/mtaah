"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** نافذة: من أسفل الشاشة على الجوال وفي وسطها على الحاسوب */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-full rounded-t-3xl bg-surface p-0 shadow-card md:m-auto md:max-w-lg md:rounded-3xl"
    >
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <header className="flex items-center justify-between gap-3 border-b px-5 py-3">
            <h2 className="text-lg">{title}</h2>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="-me-2 grid size-11 place-items-center rounded-full hover:bg-soft"><X className="size-5" /></button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
          {footer && <footer className="border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
