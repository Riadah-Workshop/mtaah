import { router } from "expo-router";
import { Eye, EyeOff, Pencil, RotateCcw, Tag, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import type { ListingStatus } from "@shared/catalog";
import { api, queryClient } from "@/lib/api";
import { useAction } from "@/lib/hooks";
import { showToast } from "./toast";
import { Btn, Sheet, T } from "./ui";

export function OwnerActions({ id, title, status, onDeleted }: { id: number; title: string; status: ListingStatus; onDeleted?: () => void }) {
  const [asking, setAsking] = useState(false);
  const refresh = () => queryClient.invalidateQueries();
  const set = useAction((next: "active" | "sold" | "hidden") => api(`/listings/${id}/status`, "POST", { status: next }), (_, next) => { showToast({ active: "إعلانك متاح من جديد", sold: "أصبح إعلانك «لم يعد متاحًا»", hidden: "أُخفي إعلانك" }[next]); void refresh(); });
  const del = useAction(() => api(`/listings/${id}`, "DELETE"), () => { setAsking(false); showToast("حُذف الإعلان"); onDeleted?.(); queryClient.removeQueries({ queryKey: ["listing", String(id)] }); void refresh(); });
  const act = (label: string, Icon: typeof Tag, next: "active" | "sold" | "hidden") => <Btn small kind="line" Icon={Icon} label={label} disabled={set.isPending} onPress={() => set.mutate(next)} />;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {status !== "rejected" && <Btn small kind="line" Icon={Pencil} label="تعديل" onPress={() => router.push({ pathname: "/edit", params: { id } })} />}
      {status === "active" && act("تم البيع", Tag, "sold")}
      {status === "active" && act("إخفاء", EyeOff, "hidden")}
      {status === "sold" && act("ما زال متاحًا", RotateCcw, "active")}
      {status === "hidden" && act("إظهار", Eye, "active")}
      <Btn small kind="bad" Icon={Trash2} label="حذف" onPress={() => setAsking(true)} />
      <Sheet open={asking} onClose={() => setAsking(false)} title="حذف الإعلان؟">
        <T>سيُحذف «{title}» وصوره ومحادثاته نهائيًا. إن بعت السلعة فاختر «تم البيع» لتبقى المحادثات.</T>
        <Btn kind="bad" label="حذف نهائيًا" busy={del.isPending} onPress={() => del.mutate(undefined)} />
        <Btn kind="line" label="تراجع" onPress={() => setAsking(false)} />
      </Sheet>
    </View>
  );
}
