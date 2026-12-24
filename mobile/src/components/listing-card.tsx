import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Camera, Eye, Heart, MapPin } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { CONDITIONS, PRICE_TYPES } from "@shared/catalog";
import { formatNumber, formatPrice, timeAgo } from "@shared/format";
import type { ListingCard as Card, Photo } from "@shared/types";
import { abs, api, queryClient } from "@/lib/api";
import { useAction, useGate } from "@/lib/hooks";
import { useColors } from "@/lib/theme";
import { showToast } from "./toast";
import { IconBtn, Mark, StatusTag, T } from "./ui";

export function useFavorite(id: number, initial: boolean) {
  const gate = useGate();
  const [on, setOn] = useState(initial);
  const save = useAction((next: boolean) => api(`/listings/${id}/favorite`, next ? "PUT" : "DELETE"), () => queryClient.invalidateQueries({ queryKey: ["favorites"] }));
  const toggle = () => gate(() => {
    const next = !on;
    setOn(next);
    void Haptics.selectionAsync().catch(() => {});
    save.mutate(next, { onSuccess: () => showToast(next ? "أُضيف إلى المفضلة. سننبّهك إذا انخفض سعره." : "أُزيل من المفضلة"), onError: () => setOn(!next) });
  });
  return { on, toggle };
}

export function Thumb({ photo, style }: { photo: Photo | null; style?: object }) {
  const c = useColors();
  return photo ? <Image source={abs(photo.thumb)} style={[{ backgroundColor: c.soft }, style]} contentFit="cover" transition={150} recyclingKey={photo.id} /> : <View style={[{ backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }, style]}><Mark size={56} opacity={0.25} /></View>;
}

export function ListingCard({ listing: l, rank, width }: { listing: Card; rank?: number; width?: number }) {
  const c = useColors();
  const { on, toggle } = useFavorite(l.id, l.favorited);
  const facts = l.highlights.length ? l.highlights : l.condition ? [CONDITIONS[l.condition]] : [];
  return (
    <View style={{ width, flex: width ? undefined : 1, backgroundColor: c.surface, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line, overflow: "hidden" }}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${l.title}، ${formatPrice(l)}، ${l.place}`} onPress={() => router.push(`/listing/${l.id}`)} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.75 : 1 })}>
        <View style={{ aspectRatio: 4 / 3 }}>
          <Thumb photo={l.photo} style={StyleSheet.absoluteFill} />
          {rank ? <View style={{ position: "absolute", top: 0, start: 0, minWidth: 40, height: 38, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", backgroundColor: c.deep, borderBottomEndRadius: 16 }}><T bold size={17} color="accent">{rank}</T></View> : null}
          {l.photoCount > 1 && <View style={{ position: "absolute", bottom: 8, start: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.65)", borderRadius: 10, paddingHorizontal: 7 }}><Camera size={12} color="#fff" /><T bold size={12} style={{ color: "#fff" }}>{l.photoCount}</T></View>}
          {l.status !== "active" && <View style={{ position: "absolute", bottom: 8, end: 8 }}><StatusTag status={l.status} /></View>}
        </View>
        <View style={{ padding: 10, gap: 1, flex: 1 }}>
          <T bold size={17} color="brand" numberOfLines={1}>{formatPrice(l)}</T>
          {(l.priceType === "exchange" || l.priceType === "negotiable") && l.price !== null && <T bold size={13} color="warn">{PRICE_TYPES[l.priceType]}</T>}
          <T bold size={15} numberOfLines={2}>{l.title}</T>
          {facts.length > 0 && <T size={13} color="muted" numberOfLines={1}>{facts.join(" · ")}</T>}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: "auto" }}><MapPin size={13} color={c.muted} /><T size={13} color="muted" numberOfLines={1} style={{ flex: 1 }}>{l.place}</T></View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T size={13} color="muted">{timeAgo(l.createdAt)}</T>
            {l.views > 0 && <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Eye size={13} color={c.muted} /><T size={13} color="muted">{formatNumber(l.views)}</T></View>}
          </View>
        </View>
      </Pressable>
      <View style={{ position: "absolute", top: 6, end: 6 }}><IconBtn Icon={Heart} label={on ? "أزل من المفضلة" : "أضف إلى المفضلة"} onPress={toggle} fill={on} color={on ? "bad" : "ink"} bg={c.surface} /></View>
    </View>
  );
}

export function Rail({ items, ranked }: { items: Card[]; ranked?: boolean }) {
  return <FlatList horizontal data={items} keyExtractor={(l) => String(l.id)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} renderItem={({ item, index }) => <ListingCard listing={item} width={210} rank={ranked ? index + 1 : undefined} />} />;
}

/** عمودان على الجوال، وأكثر على الأجهزة اللوحية */
export const useColumns = () => Math.max(2, Math.floor(useWindowDimensions().width / 230));

/** يكمل الصف الأخير حتى لا تتمدد بطاقة وحيدة */
export const padRow = <X,>(items: X[], columns: number): (X | null)[] => [...items, ...Array<null>((columns - (items.length % columns)) % columns).fill(null)];
