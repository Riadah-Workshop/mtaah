import { useQuery } from "@tanstack/react-query";
import { useHeaderHeight } from "expo-router/react-navigation";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Check, CheckCheck, Send } from "lucide-react-native";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LIMITS } from "@shared/catalog";
import type { ConversationDetail } from "@shared/types";
import { Thumb } from "@/components/listing-card";
import { Err, Pending, StatusTag, T } from "@/components/ui";
import { BlockButton, ReviewButton } from "@/components/user-actions";
import { abs, api } from "@/lib/api";
import { useAction } from "@/lib/hooks";
import { FONT, useColors } from "@/lib/theme";

const two = (n: number) => String(n).padStart(2, "0");
const clock = (iso: string) => { const d = new Date(iso); return `${d.getHours() % 12 || 12}:${two(d.getMinutes())} ${d.getHours() < 12 ? "ص" : "م"}`; };
const dayOf = (iso: string) => { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };

export default function ChatScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const header = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  const [body, setBody] = useState("");
  const { data, error, refetch } = useQuery({ queryKey: ["chat", id], queryFn: () => api<ConversationDetail>(`/conversations/${id}`), refetchInterval: 4000, staleTime: 0 });
  const send = useAction((text: string) => api(`/conversations/${id}`, "POST", { body: text }), () => { setBody(""); void refetch(); }, true);
  if (!data) return <Pending error={error} retry={() => void refetch()} />;
  const list = [...data.messages].reverse();
  const text = body.trim();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={header} style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: data.peer.name }} />
      <View style={{ backgroundColor: c.surface, borderBottomWidth: 1, borderColor: c.line, padding: 10, gap: 8 }}>
        <Pressable accessibilityRole="link" onPress={() => router.push(`/listing/${data.listing.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Thumb photo={data.listing.thumb ? { id: data.listing.thumb, thumb: data.listing.thumb, url: abs(data.listing.thumb), width: 1, height: 1 } : null} style={{ width: 44, height: 44, borderRadius: 10, overflow: "hidden" }} />
          <T bold numberOfLines={1} style={{ flex: 1 }}>{data.listing.title}</T><StatusTag status={data.listing.status} />
        </Pressable>
        <View style={{ flexDirection: "row", gap: 8 }}>{data.canReview && <ReviewButton small sellerId={data.peer.id} />}<BlockButton small id={data.peer.id} blocked={data.blocked} /></View>
      </View>
      <FlatList
        inverted style={{ flex: 1 }} data={list} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 14, gap: 6 }} keyboardDismissMode="interactive"
        renderItem={({ item: m, index }) => (
          <View>
            {dayOf(m.createdAt) !== (list[index + 1] && dayOf(list[index + 1].createdAt)) && <T size={13} color="muted" style={{ textAlign: "center", marginVertical: 8 }}>{dayOf(m.createdAt)}</T>}
            <View style={{ alignSelf: m.mine ? "flex-start" : "flex-end", maxWidth: "82%", backgroundColor: m.mine ? c.fill : c.surface, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 6 }}>
              <T selectable style={m.mine && { color: "#fff" }}>{m.body}</T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><T size={12} color="muted" style={m.mine && { color: "#fff" }}>{clock(m.createdAt)}</T>{m.mine && (m.read ? <CheckCheck size={15} color="#fff" /> : <Check size={15} color="#fff" />)}</View>
            </View>
          </View>
        )}
      />
      {data.blocked ? <T color="muted" style={{ textAlign: "center", padding: 16, paddingBottom: bottom + 16 }}>حظرت هذا المستخدم. ارفع الحظر لتراسله.</T> : (
        <View style={{ backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.line, padding: 10, paddingBottom: Math.max(10, bottom), gap: 4 }}>
          <Err>{send.error?.message}</Err>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
            <TextInput accessibilityLabel="رسالتك" placeholder="اكتب رسالتك" placeholderTextColor={c.muted} multiline maxLength={LIMITS.message} value={body} onChangeText={setBody} style={{ flex: 1, minHeight: 46, maxHeight: 130, borderWidth: 1, borderColor: c.field, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, color: c.ink, fontFamily: FONT.regular, fontSize: 16, writingDirection: "rtl" }} />
            <Pressable accessibilityRole="button" accessibilityLabel="إرسال" disabled={!text || send.isPending} onPress={() => send.mutate(text)} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.fill, alignItems: "center", justifyContent: "center", opacity: text && !send.isPending ? 1 : 0.5 }}><Send size={20} color="#fff" style={{ transform: [{ scaleX: -1 }] }} /></Pressable>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
