import { Star } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { api, queryClient } from "@/lib/api";
import { useAction, useGate } from "@/lib/hooks";
import { showToast } from "./toast";
import { Btn, Err, Field, Sheet, T } from "./ui";

export function BlockButton({ id, blocked, small }: { id: string; blocked: boolean; small?: boolean }) {
  const gate = useGate();
  const act = useAction(() => api(`/users/${id}/block`, blocked ? "DELETE" : "PUT"), () => { showToast(blocked ? "رُفع الحظر" : "حُظر المستخدم. لن ترى إعلاناته ولن يستطيع مراسلتك."); void queryClient.invalidateQueries(); });
  return <Btn small={small} kind="line" label={blocked ? "رفع الحظر" : "حظر"} busy={act.isPending} onPress={() => gate(() => act.mutate(undefined))} />;
}

export function ReviewButton({ sellerId, small }: { sellerId: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const send = useAction(() => api(`/users/${sellerId}/review`, "POST", { rating, comment }), () => { setOpen(false); showToast("شكرًا، نُشر تقييمك"); void queryClient.invalidateQueries(); }, true);
  return (
    <>
      <Btn small={small} kind="soft" Icon={Star} label="قيّم" accessibilityLabel="قيّم البائع" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="كيف كان تعاملك مع البائع؟">
        <View accessibilityRole="radiogroup" style={{ flexDirection: "row", justifyContent: "center" }}>
          {[1, 2, 3, 4, 5].map((n) => <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: rating === n }} accessibilityLabel={`${n} من 5`} onPress={() => setRating(n)} style={{ padding: 6 }}><T size={36} color={n <= rating ? "warn" : "field"}>★</T></Pressable>)}
        </View>
        <Field label="تعليق (اختياري)" multiline maxLength={500} value={comment} onChangeText={setComment} style={{ minHeight: 80 }} />
        <Err>{send.error?.message}</Err>
        <Btn label="نشر التقييم" busy={send.isPending} onPress={() => send.mutate(undefined)} />
      </Sheet>
    </>
  );
}
