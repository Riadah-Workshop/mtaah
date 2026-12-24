"use client";
import { Check, CheckCheck, ChevronRight, Send } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LIMITS } from "@shared/catalog";
import type { ConversationDetail } from "@shared/types";
import { api, useAction } from "@/lib/client";
import { poll } from "@/lib/poll";
import { Avatar, FieldError, StatusTag } from "./ui";
import { BlockButton, ReviewButton } from "./user-actions";

const clock = (iso: string) => new Date(iso).toLocaleTimeString("ar-SY-u-nu-latn", { hour: "numeric", minute: "2-digit" });
const dayName = (iso: string) => new Date(iso).toLocaleDateString("ar-SY-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });

export function Chat({ initial }: { initial: ConversationDetail }) {
  const [chat, setChat] = useState(initial);
  const [body, setBody] = useState("");
  const { busy, error, run } = useAction();
  const end = useRef<HTMLDivElement>(null);
  const refresh = useCallback(() => api<ConversationDetail>(`/conversations/${initial.id}`).then(setChat), [initial.id]);
  useEffect(() => poll(refresh, 4000), [refresh]);
  const lastId = chat.messages.at(-1)?.id;
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [lastId]);

  function send() {
    const text = body.trim();
    if (!text || busy) return;
    void run(async () => { await api(`/conversations/${chat.id}`, "POST", { body: text }); setBody(""); await refresh(); });
  }
  return (
    <section aria-label={`محادثة مع ${chat.peer.name}`} className="flex h-[calc(100dvh-5rem)] min-h-0 flex-col bg-surface max-md:-mb-12 md:h-full md:card md:overflow-hidden">
      <header className="flex items-center gap-3 border-b px-3 py-2">
        <Link href="/messages" aria-label="كل المحادثات" className="grid size-11 place-items-center rounded-full hover:bg-soft md:hidden"><ChevronRight /></Link>
        <Link href={`/user/${chat.peer.id}`} className="flex min-w-0 flex-1 items-center gap-3"><Avatar name={chat.peer.name} image={chat.peer.image} /><strong className="truncate">{chat.peer.name}</strong></Link>
        {chat.canReview && <ReviewButton sellerId={chat.peer.id} />}
        <BlockButton key={String(chat.blocked)} id={chat.peer.id} blocked={chat.blocked} className="btn btn-line px-3 text-sm" />
      </header>
      <Link href={`/listing/${chat.listing.id}`} className="flex items-center gap-3 border-b bg-soft px-4 py-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={chat.listing.thumb ?? "/mark.svg"} alt="" className="size-11 rounded-lg object-cover" />
        <span className="min-w-0 flex-1 truncate font-semibold">{chat.listing.title}</span>
        <StatusTag status={chat.listing.status} />
      </Link>
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain p-4" aria-live="polite">
        {chat.messages.map((m, i) => {
          const day = dayName(m.createdAt);
          return (
            <div key={m.id}>
              {(i === 0 || day !== dayName(chat.messages[i - 1].createdAt)) && <p className="my-3 text-center text-sm text-muted" suppressHydrationWarning>{day}</p>}
              <div className={`flex ${m.mine ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.mine ? "rounded-ss-md bg-fill text-white" : "rounded-se-md bg-soft"}`}>
                  <p className="break-words whitespace-pre-line">{m.body}</p>
                  <p className={`mt-0.5 flex items-center gap-1 text-xs ${m.mine ? "text-white/85" : "text-muted"}`}><span suppressHydrationWarning>{clock(m.createdAt)}</span>{m.mine && (m.read ? <CheckCheck className="size-4" aria-label="قُرئت" /> : <Check className="size-4" aria-label="أُرسلت" />)}</p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {error && <div className="px-4"><FieldError>{error.message}</FieldError></div>}
      {chat.blocked
        ? <p className="border-t p-4 text-center text-muted">حظرت هذا المستخدم. ارفع الحظر لتراسله.</p>
        : (
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <label className="flex-1"><span className="sr-only">رسالتك</span><textarea rows={1} value={body} maxLength={LIMITS.message} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} placeholder="اكتب رسالتك" className="input field-sizing-content max-h-36 resize-none" /></label>
            <button disabled={busy || !body.trim()} aria-label="إرسال" className="btn btn-fill size-12 rounded-full p-0"><Send className="size-5 -scale-x-100" aria-hidden /></button>
          </form>
        )}
    </section>
  );
}
