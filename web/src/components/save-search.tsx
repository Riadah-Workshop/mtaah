"use client";
import { BellPlus, BellRing } from "lucide-react";
import { useState } from "react";
import { api, useAction } from "@/lib/client";
import { toast } from "./toast";

export function SaveSearch({ name, query }: { name: string; query: Record<string, string> }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  if (!Object.keys(query).length) return null;
  const Icon = saved ? BellRing : BellPlus;
  return (
    <div>
      <button type="button" disabled={busy || saved} className="btn btn-soft" onClick={() => run(() => api("/me/searches", "POST", { name, query }), () => { setSaved(true); toast("سننبّهك عند نشر إعلان جديد يطابق هذا البحث"); })}>
        <Icon className="size-5" aria-hidden />{saved ? "سننبّهك بالجديد" : "نبّهني بالجديد"}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-bad">{error.message}</p>}
    </div>
  );
}
