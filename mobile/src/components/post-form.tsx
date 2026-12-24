import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Camera, ImagePlus, Star, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, View } from "react-native";
import { CONDITIONS, CURRENCIES, LIMITS, PRICE_TYPES, type Condition, type Currency, type PriceType } from "@shared/catalog";
import { formatNumber, normalizeArabic } from "@shared/format";
import type { Category, Photo } from "@shared/types";
import { abs, api, queryClient } from "@/lib/api";
import { useAction, useCatalog, useMe } from "@/lib/hooks";
import { useColors } from "@/lib/theme";
import { CategoryIcon } from "./category-icon";
import { PlacePicker, type PickedPlace } from "./place-picker";
import { Select } from "./select";
import { showToast } from "./toast";
import { Btn, Card, Chip, Err, Field, FormScreen, IconBtn, Pending, T, Title } from "./ui";

export type PostValues = {
  title: string; description: string; categoryId: string; place: PickedPlace | null; priceType: PriceType; price: string; currency: Currency;
  condition: Condition | ""; attributes: Record<string, string>; phone: string; whatsapp: boolean; photos: Photo[];
};
const DRAFT = "mtaah-draft";
const digits = (s: string) => normalizeArabic(s).replace(/\D/g, "").slice(0, 12);

export function PostForm({ editId, saved }: { editId?: number; saved?: PostValues }) {
  const catalog = useCatalog();
  const { me } = useMe();
  // المسودة محفوظة في الجهاز، فلا يضيع ما كُتب إذا أُغلق التطبيق
  const draft = useQuery({ queryKey: ["draft"], queryFn: async () => JSON.parse((await AsyncStorage.getItem(DRAFT)) ?? "{}") as Partial<PostValues>, enabled: !editId, gcTime: 0, staleTime: Infinity });
  const [round, setRound] = useState(0);
  if (!catalog.data) return <Pending error={catalog.error} retry={() => void catalog.refetch()} />;
  if (!saved && (!draft.isFetched || !me)) return <Pending />;
  const blank: PostValues = { title: "", description: "", categoryId: "", place: null, priceType: "fixed", price: "", currency: "SYP", condition: "", attributes: {}, phone: me?.phone ?? "", whatsapp: true, photos: [] };
  const reset = () => { void AsyncStorage.removeItem(DRAFT); setRound((n) => n + 1); };
  return <Form key={round} categories={catalog.data.categories} editId={editId} initial={saved ?? { ...blank, ...(round ? {} : draft.data) }} reset={reset} />;
}

function Form({ categories, editId, initial, reset }: { categories: Category[]; editId?: number; initial: PostValues; reset: () => void }) {
  const c = useColors();
  const [v, setV] = useState(initial);
  const [restored] = useState(!editId && Boolean(initial.title || initial.categoryId || initial.photos.length));
  const [root, setRoot] = useState(categories.find((x) => x.id === initial.categoryId)?.parentId ?? "");
  const [uploading, setUploading] = useState(0);
  const set = <K extends keyof PostValues>(k: K, value: PostValues[K]) => setV((old) => ({ ...old, [k]: value }));
  useEffect(() => { if (!editId && v !== initial) AsyncStorage.setItem(DRAFT, JSON.stringify(v)).catch(() => {}); }, [v, editId, initial]);

  const category = categories.find((x) => x.id === v.categoryId);
  const parent = categories.find((x) => x.id === root);
  const priced = v.priceType !== "free" && v.priceType !== "contact";

  async function addPhotos(camera: boolean) {
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return showToast("اسمح لمتاح باستخدام الكاميرا من إعدادات الجهاز");
    const left = LIMITS.photos - v.photos.length;
    const picked = await (camera ? ImagePicker.launchCameraAsync({ mediaTypes: ["images"] }) : ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: left, orderedSelection: true }));
    if (picked.canceled) return;
    const assets = picked.assets.slice(0, left);
    setUploading(assets.length);
    for (const a of assets) {
      try {
        const task = ImageManipulator.manipulate(a.uri);
        if (Math.max(a.width, a.height) > 1600) task.resize(a.width >= a.height ? { width: 1600 } : { height: 1600 });
        const small = await (await task.renderAsync()).saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
        const form = new FormData();
        if (Platform.OS === "web") form.append("file", await (await fetch(small.uri)).blob(), "photo.jpg");
        else form.append("file", { uri: small.uri, name: "photo.jpg", type: "image/jpeg" } as unknown as Blob);
        const photo = await api<Photo>("/photos", "POST", form);
        setV((old) => ({ ...old, photos: [...old.photos, photo] }));
      } catch (e) {
        showToast((e as Error).message);
      }
      setUploading((n) => n - 1);
    }
  }

  const send = useAction(() => {
    const { place, photos, price, ...rest } = v;
    const body = { ...rest, price: priced && price ? Number(price) : null, condition: v.condition || null, categoryId: v.categoryId || undefined, placeId: place?.id, photoIds: photos.map((p) => p.id) };
    return api<{ id: number; status: string }>(editId ? `/listings/${editId}` : "/listings", editId ? "PUT" : "POST", body);
  }, (r) => {
    showToast(r.status === "pending" ? "استلمنا إعلانك، وسيظهر بعد مراجعة سريعة" : editId ? "حُفظت التعديلات" : "إعلانك متاح الآن");
    void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "draft" });
    if (editId) router.back();
    else { reset(); router.push(`/listing/${r.id}`); }
  }, true);
  const err = (f: string) => (send.error?.field?.split(".")[0] === f ? send.error.message : undefined);
  useEffect(() => { if (send.error) showToast(send.error.message); }, [send.error]);
  const wrap = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;
  const tile = { width: 92, height: 92, borderRadius: 16 } as const;

  return (
    <FormScreen>
      {restored && <Card style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8 }}><T style={{ flex: 1 }}>أكملنا لك من حيث توقفت.</T><Btn small kind="soft" label="ابدأ من جديد" onPress={reset} /></Card>}
      <Card>
        <Title size={18}>الصور</Title>
        <T size={14} color="muted">حتى {LIMITS.photos} صور. الصورة الأولى هي الغلاف.</T>
        <View style={wrap}>
          {v.photos.map((p, i) => (
            <View key={p.id} style={{ ...tile, overflow: "hidden" }}>
              <Image source={abs(p.thumb)} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={`الصورة ${i + 1}`} />
              <View style={{ position: "absolute", top: 2, end: 2 }}><IconBtn Icon={X} size={34} bg={c.surface} label={`احذف الصورة ${i + 1}`} onPress={() => set("photos", v.photos.filter((x) => x !== p))} /></View>
              {i === 0 ? <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.65)" }}><T bold size={12} style={{ color: "#fff", textAlign: "center" }}>الغلاف</T></View> : <View style={{ position: "absolute", bottom: 2, start: 2 }}><IconBtn Icon={Star} size={34} bg={c.surface} label={`اجعل الصورة ${i + 1} غلافًا`} onPress={() => set("photos", [p, ...v.photos.filter((x) => x !== p)])} /></View>}
            </View>
          ))}
          {Array.from({ length: uploading }, (_, i) => <View key={`u${i}`} accessibilityLabel="جارٍ رفع صورة" style={{ ...tile, backgroundColor: c.soft, justifyContent: "center" }}><ActivityIndicator color={c.brand} /></View>)}
          {v.photos.length + uploading < LIMITS.photos && ([["المعرض", ImagePlus, false], ...(Platform.OS === "web" ? [] : [["الكاميرا", Camera, true] as const])] as const).map(([label, Icon, camera]) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={camera ? "صوّر الآن" : "اختر من المعرض"} onPress={() => void addPhotos(camera)} style={{ ...tile, borderWidth: 1.5, borderStyle: "dashed", borderColor: c.field, alignItems: "center", justifyContent: "center" }}><Icon size={26} color={c.brand} /><T bold size={13} color="brand">{label}</T></Pressable>
          ))}
        </View>
        <Err>{err("photoIds")}</Err>
      </Card>

      <Card>
        <Title size={18}>القسم</Title>
        {!root ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 12 }}>
            {categories.filter((x) => !x.parentId).map((x) => <Pressable key={x.id} accessibilityRole="button" onPress={() => { setRoot(x.id); setV((o) => ({ ...o, categoryId: "", attributes: {} })); }} style={{ width: "25%", alignItems: "center", gap: 4 }}><View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }}><CategoryIcon name={x.icon} size={26} color={c.brand} /></View><T size={12} bold style={{ textAlign: "center", lineHeight: 17 }}>{x.nameAr}</T></Pressable>)}
          </View>
        ) : (
          <>
            <Btn small kind="soft" label={`${parent?.nameAr}: تغيير القسم`} onPress={() => { setRoot(""); set("categoryId", ""); }} />
            <View style={wrap}>{categories.filter((x) => x.parentId === root).map((x) => <Chip key={x.id} label={x.nameAr} on={v.categoryId === x.id} onPress={() => setV((o) => ({ ...o, categoryId: x.id, attributes: {} }))} />)}</View>
          </>
        )}
        <Err>{err("categoryId")}</Err>
      </Card>

      <Card>
        <Title size={18}>التفاصيل</Title>
        <Field label="عنوان الإعلان" value={v.title} maxLength={LIMITS.title} onChangeText={(x) => set("title", x)} placeholder="مثال: كيا ريو 2011 أوتوماتيك" error={err("title")} hint={`${v.title.length} من ${LIMITS.title}`} />
        {category?.fields.map((f) => <View key={f.key}>{f.type === "select"
          ? <Select label={f.label} empty="غير محدد" value={v.attributes[f.key] ?? ""} options={(f.options ?? []).map((o) => [o, o])} onChange={(x) => set("attributes", { ...v.attributes, [f.key]: x })} />
          : <Field label={f.unit ? `${f.label} (${f.unit})` : f.label} keyboardType="number-pad" value={v.attributes[f.key] ?? ""} onChangeText={(x) => set("attributes", { ...v.attributes, [f.key]: digits(x) })} />}</View>)}
        {parent && !parent.noCondition && <View style={{ gap: 6 }}><T bold>الحالة</T><View style={wrap}>{Object.entries(CONDITIONS).map(([k, l]) => <Chip key={k} label={l} on={v.condition === k} onPress={() => set("condition", v.condition === k ? "" : (k as Condition))} />)}</View></View>}
        <Field label="الوصف" multiline value={v.description} maxLength={LIMITS.description} onChangeText={(x) => set("description", x)} placeholder="اذكر الحالة والعيوب إن وجدت وسبب البيع وما يشمله السعر." error={err("description")} style={{ minHeight: 130 }} />
      </Card>

      <Card>
        <Title size={18}>السعر</Title>
        <View style={wrap}>{Object.entries(PRICE_TYPES).map(([k, l]) => <Chip key={k} label={l} on={v.priceType === k} onPress={() => set("priceType", k as PriceType)} />)}</View>
        {priced && (
          <>
            <Field accessibilityLabel="السعر" keyboardType="number-pad" value={v.price ? formatNumber(Number(v.price)) : ""} onChangeText={(x) => set("price", digits(x.replace(/[,،]/g, "")))} placeholder={v.priceType === "exchange" ? "القيمة التقريبية (اختياري)" : "السعر"} hint={v.currency === "SYP" ? "اكتب السعر بالليرة الجديدة، أي بعد حذف الصفرين." : undefined} />
            <View style={wrap}>{Object.entries(CURRENCIES).map(([k, x]) => <Chip key={k} label={x.hint} on={v.currency === k} onPress={() => set("currency", k as Currency)} />)}</View>
          </>
        )}
        <Err>{err("price")}</Err>
      </Card>

      <Card>
        <Title size={18}>المكان والتواصل</Title>
        <PlacePicker value={v.place} onChange={(p) => set("place", p)} invalid={Boolean(err("placeId"))} />
        <Err>{err("placeId")}</Err>
        <Field label="رقم الجوال (اختياري)" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" value={v.phone} onChangeText={(x) => set("phone", x)} placeholder="09xxxxxxxx" error={err("phone")} hint="يظهر فقط لمن سجّل الدخول وطلب رؤيته." />
        {v.phone ? <Chip label="الرقم متاح على واتساب" on={v.whatsapp} onPress={() => set("whatsapp", !v.whatsapp)} /> : null}
      </Card>
      <Err>{send.error?.message}</Err>
      <Btn label={uploading ? "انتظر اكتمال الصور…" : editId ? "حفظ التعديلات" : "انشر الإعلان مجانًا"} disabled={uploading > 0} busy={send.isPending} onPress={() => send.mutate(undefined)} />
    </FormScreen>
  );
}
