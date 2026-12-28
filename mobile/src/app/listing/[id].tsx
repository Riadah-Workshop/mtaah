import { useQuery } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { ChevronLeft, Eye, Flag, Heart, MapPin, MessageCircle, Phone, Share2, ShieldCheck } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CONDITIONS, LIMITS, PRICE_TYPES, REPORT_REASONS } from "@shared/catalog";
import { presetFromListing } from "@shared/property-check";
import { valueTypeOf } from "@shared/property-money";
import { countListings, formatNumber, formatPrice, timeAgo } from "@shared/format";
import type { ListingCard, ListingDetail } from "@shared/types";
import { Gallery } from "@/components/gallery";
import { Rail, Thumb, useFavorite } from "@/components/listing-card";
import { OwnerActions } from "@/components/owner-actions";
import { showToast } from "@/components/toast";
import { Avatar, Btn, Card, Chip, Err, Field, Pending, Sheet, Stars, StatusTag, T, Title } from "@/components/ui";
import { API, api } from "@/lib/api";
import { useAction, useCatalog, useGate } from "@/lib/hooks";
import { registerPush } from "@/lib/push";
import { useColors } from "@/lib/theme";

const QUICK = ["مرحبًا، هل ما زال متاحًا؟", "ما آخر سعر؟", "أين يمكنني معاينته؟", "هل تقبل المبادلة؟"];

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = useQuery({ queryKey: ["listing", id], queryFn: () => api<{ listing: ListingDetail; similar: ListingCard[] }>(`/listings/${id}`) });
  const active = data?.listing.status === "active";
  useEffect(() => { if (active) api(`/listings/${id}/view`, "POST").catch(() => {}); }, [id, active]);
  return <><Stack.Screen options={{ title: data ? `إعلان رقم ${id}` : "الإعلان" }} />{data ? <Listing key={id} l={data.listing} similar={data.similar} /> : <Pending error={error} retry={() => void refetch()} />}</>;
}

function Listing({ l, similar }: { l: ListingDetail; similar: ListingCard[] }) {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  const property = useCatalog().data?.categories.find((x) => x.id === l.categoryId)?.parentId === "real-estate";
  const { on, toggle } = useFavorite(l.id, l.favorited);
  const facts = [...(l.condition ? [{ key: "condition", label: "الحالة", value: CONDITIONS[l.condition] }] : []), ...l.attributes, { key: "place", label: "المكان", value: l.place }];
  const share = () => Share.share({ message: Platform.OS === "ios" ? `${l.title} | متاح` : `${l.title} | متاح\n${API}/listing/${l.id}`, url: `${API}/listing/${l.id}` }).catch(() => {});
  const meta = (Icon: typeof Eye, text: string) => <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Icon size={15} color={c.muted} /><T size={14} color="muted">{text}</T></View>;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {l.photos.length ? <Gallery photos={l.photos} title={l.title} /> : <Thumb photo={null} style={{ height: 180 }} />}
        <View style={{ padding: 16, gap: 16 }}>
          <View style={{ gap: 4 }}>
            {l.status !== "active" && <StatusTag status={l.status} />}
            <T bold size={26} color="brand">{formatPrice(l)}</T>
            {(l.priceType === "negotiable" || l.priceType === "exchange") && l.price !== null && <T bold color="warn">{PRICE_TYPES[l.priceType]}</T>}
            <Title selectable>{l.title}</Title>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 16 }}>{meta(MapPin, l.place)}<T size={14} color="muted">نُشر {timeAgo(l.createdAt)}</T>{l.views > 0 && meta(Eye, `${formatNumber(l.views)} مشاهدة`)}{l.favorites > 0 && meta(Heart, `في مفضلة ${formatNumber(l.favorites)}`)}</View>
          </View>
          {l.isOwner && <OwnerActions id={l.id} title={l.title} status={l.status} onDeleted={() => router.back()} />}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {!l.isOwner && <Btn small kind="line" style={{ flex: 1 }} Icon={Heart} label={on ? "في المفضلة" : "المفضلة"} onPress={toggle} />}
            <Btn small kind="line" style={{ flex: 1 }} Icon={Share2} label="مشاركة" onPress={share} />
            {!l.isOwner && <Report id={l.id} />}
          </View>
          <Card style={{ gap: 0 }}>
            <Title size={18}>المواصفات</Title>
            {facts.map((f) => <View key={f.key} style={{ flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}><T color="muted">{f.label}</T><T bold style={{ flexShrink: 1 }}>{f.value}</T></View>)}
          </Card>
          <Card><Title size={18}>الوصف</Title><T selectable>{l.description}</T></Card>
          <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${l.seller.id}`)}>
            <Card style={{ flexDirection: "row", alignItems: "center" }}>
              <Avatar name={l.seller.name} image={l.seller.image} size={50} />
              <View style={{ flex: 1 }}><T bold numberOfLines={1}>{l.seller.name}</T>{l.seller.rating !== null ? <T size={14}><Stars value={l.seller.rating} size={14} /> {l.seller.rating} ({l.seller.ratingCount})</T> : <T size={14} color="muted">{countListings(l.seller.activeListings)}</T>}</View>
              <ChevronLeft size={20} color={c.muted} />
            </Card>
          </Pressable>
          {property && l.rawAttributes.deal !== "للإيجار" && !l.isOwner && (
            <Card>
              <Title size={18}>قبل أن تدفع</Title>
              <T size={14} color="muted">افحص أوراق العقار بأسئلة قصيرة مبنية على القانون السوري، وقارن السعر بالمنطقة.</T>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn small kind="soft" style={{ flex: 1 }} label="افحص الأوراق" onPress={() => router.push({ pathname: "/guide/check", params: presetFromListing(l) })} />
                <Btn small kind="line" style={{ flex: 1 }} label="قارن السعر" onPress={() => router.push({ pathname: "/guide/value", params: { type: valueTypeOf(l.categoryId, l.rawAttributes.use), place: l.placeIds.at(-1), name: l.place } })} />
              </View>
            </Card>
          )}
          <View style={{ flexDirection: "row", gap: 12, backgroundColor: c["warn-soft"], borderRadius: 18, padding: 14 }}><ShieldCheck size={24} color={c.warn} /><T size={14} style={{ flex: 1 }}>التقِ البائع في مكان عام، وعاين قبل الدفع، ولا تحوّل عربونًا مسبقًا.</T></View>
        </View>
        {similar.length > 0 && <View style={{ gap: 8 }}><Title size={19} style={{ paddingHorizontal: 16 }}>إعلانات مشابهة</Title><Rail items={similar} /></View>}
      </ScrollView>
      {l.status === "active" && !l.isOwner && <View style={{ backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line, padding: 12, paddingBottom: Math.max(12, bottom) }}><Contact l={l} /></View>}
    </View>
  );
}

function Contact({ l }: { l: ListingDetail }) {
  const gate = useGate();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState(QUICK[0]);
  const [contact, setContact] = useState<{ phone: string; whatsapp: boolean } | null>(null);
  const reveal = useAction(() => api<{ phone: string; whatsapp: boolean }>(`/listings/${l.id}/phone`, "POST"), setContact);
  const send = useAction(() => api<{ id: string }>(`/listings/${l.id}/message`, "POST", { body }), (r) => { setOpen(false); router.push(`/messages/${r.id}`); void registerPush(true); }, true);
  const go = (url: string) => Linking.openURL(url).catch(() => showToast("لا يوجد تطبيق على جهازك لفتح هذا الرابط"));
  const openWhatsApp = (phone: string) => go(`https://wa.me/${phone.replace(/^00/, "").replace(/^0/, "963")}?text=${encodeURIComponent(`مرحبًا، رأيت إعلانك «${l.title}» في متاح. هل ما زال متاحًا؟`)}`);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn style={{ flex: 1 }} Icon={MessageCircle} label="راسل البائع" onPress={() => gate(() => setOpen(true))} />
        {l.hasPhone && !contact && <Btn style={{ flex: 1 }} kind="soft" Icon={Phone} label="أظهر الرقم" busy={reveal.isPending} onPress={() => gate(() => reveal.mutate(undefined))} />}
        {contact && <Btn style={{ flex: 1 }} kind="soft" Icon={Phone} label={contact.phone} accessibilityLabel={`اتصل على ${contact.phone}`} onPress={() => go(`tel:${contact.phone}`)} />}
      </View>
      {contact?.whatsapp && <Btn small kind="line" label="واتساب" onPress={() => openWhatsApp(contact.phone)} />}
      <Sheet open={open} onClose={() => setOpen(false)} title="راسل البائع">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{QUICK.map((q) => <Chip key={q} label={q} on={q === body} onPress={() => setBody(q)} />)}</View>
        <Field multiline accessibilityLabel="الرسالة" maxLength={LIMITS.message} value={body} onChangeText={setBody} error={send.error?.message} style={{ minHeight: 90 }} />
        <Btn label="إرسال" busy={send.isPending} onPress={() => send.mutate(undefined)} />
      </Sheet>
    </View>
  );
}

function Report({ id }: { id: number }) {
  const gate = useGate();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const send = useAction(() => api(`/listings/${id}/report`, "POST", { reason, details }), () => { setOpen(false); showToast("وصلنا بلاغك، وسنراجع الإعلان. شكرًا لك."); }, true);
  return (
    <>
      <Btn small kind="line" style={{ flex: 1 }} Icon={Flag} label="إبلاغ" onPress={() => gate(() => setOpen(true))} />
      <Sheet open={open} onClose={() => setOpen(false)} title="ما المشكلة في هذا الإعلان؟">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{Object.entries(REPORT_REASONS).map(([k, label]) => <Chip key={k} label={label} on={reason === k} onPress={() => setReason(k)} />)}</View>
        <Field label="تفاصيل (اختياري)" multiline maxLength={1000} value={details} onChangeText={setDetails} style={{ minHeight: 80 }} />
        <Err>{send.error?.message}</Err>
        <Btn label="إرسال البلاغ" busy={send.isPending} onPress={() => send.mutate(undefined)} />
      </Sheet>
    </>
  );
}
