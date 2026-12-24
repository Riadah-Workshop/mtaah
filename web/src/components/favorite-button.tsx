"use client";
import { Heart } from "lucide-react";
import { useState } from "react";
import { api, ApiFail, goLogin } from "@/lib/client";
import { toast } from "./toast";

export function FavoriteButton({ id, initial, label }: { id: number; initial: boolean; label?: boolean }) {
  const [on, setOn] = useState(initial);
  async function toggle() {
    const next = !on;
    setOn(next);
    try {
      await api(`/listings/${id}/favorite`, next ? "PUT" : "DELETE");
      toast(next ? "أُضيف إلى المفضلة. سننبّهك إذا انخفض سعره." : "أُزيل من المفضلة");
    } catch (e) {
      setOn(!next);
      if (e instanceof ApiFail && e.status === 401) goLogin();
      else toast((e as Error).message);
    }
  }
  const icon = <Heart className={`size-5 ${on ? "fill-bad text-bad" : ""}`} aria-hidden />;
  return label
    ? <button type="button" onClick={toggle} aria-pressed={on} className="btn btn-line">{icon}{on ? "في المفضلة" : "أضف للمفضلة"}</button>
    : <button type="button" onClick={toggle} aria-pressed={on} aria-label="المفضلة" className="grid size-11 place-items-center rounded-full bg-surface/95 text-ink shadow-card">{icon}</button>;
}
