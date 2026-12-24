"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { timeAgo } from "@shared/format";
import type { ConversationItem } from "@shared/types";
import { api } from "@/lib/client";
import { poll } from "@/lib/poll";
import { Avatar, Empty } from "./ui";

export function ConversationList({ initial }: { initial: ConversationItem[] }) {
  const [items, setItems] = useState(initial);
  const path = usePathname();
  useEffect(() => poll(() => api<{ items: ConversationItem[] }>("/conversations").then((r) => setItems(r.items)), 15_000), []);
  const inChat = path !== "/messages";
  return (
    <section aria-label="المحادثات" className={`min-h-0 md:card md:overflow-y-auto md:p-2 ${inChat ? "max-md:hidden" : "max-md:px-4"}`}>
      <h1 className="px-2 py-2 text-2xl">الرسائل</h1>
      {!items.length && <Empty title="لا رسائل بعد" text="عندما تراسل بائعًا أو يراسلك مشترٍ ستظهر المحادثة هنا." href="/search" action="تصفّح الإعلانات" />}
      <ul>
        {items.map((c) => {
          const on = path === `/messages/${c.id}`;
          return (
            <li key={c.id}>
              <Link href={`/messages/${c.id}`} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-2xl p-3 hover:bg-soft ${on ? "bg-soft" : ""}`}>
                <Avatar name={c.peer.name} image={c.peer.image} className="size-12" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2"><strong className="truncate">{c.peer.name}</strong><span className="shrink-0 text-xs text-muted" suppressHydrationWarning>{timeAgo(c.lastAt)}</span></span>
                  <span className="block truncate text-sm text-brand">{c.listing.title}</span>
                  <span className={`block truncate text-sm ${c.unread && !on ? "font-semibold" : "text-muted"}`}>{c.lastMessage}</span>
                </span>
                {c.unread > 0 && !on && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-fill px-1.5 text-xs font-bold text-white">{c.unread}<span className="sr-only"> غير مقروء</span></span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
