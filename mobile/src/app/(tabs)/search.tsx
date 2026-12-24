import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BellPlus, Search, SlidersHorizontal } from "lucide-react-native";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { FlatList, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CONDITIONS, CURRENCIES, PRICE_TYPES, SORTS, type FieldDef } from "@shared/catalog";
import { countListings } from "@shared/format";
import type { ListingCard, Page, Place } from "@shared/types";
import { CategoryIcon } from "@/components/category-icon";
import { ListingGrid } from "@/components/listing-grid";
import { PlacePicker, type PickedPlace } from "@/components/place-picker";
import { Select } from "@/components/select";
import { showToast } from "@/components/toast";
import { Btn, Chip, Empty, Field, Sheet, T } from "@/components/ui";
import { api, query } from "@/lib/api";
import { useAction, useCatalog, useGate, useMe } from "@/lib/hooks";
import { registerPush } from "@/lib/push";
import { FONT, useColors } from "@/lib/theme";
import { useDebounced } from "@/lib/use-debounced";

type Values = Record<string, string>;
const clean = (v: Values) => Object.fromEntries(Object.entries(v).filter(([k, x]) => x && k !== "focus"));

export default function SearchScreen() {
  const c = useColors();
  const router = useRouter();
  const gate = useGate();
  const { me } = useMe();
  const { top } = useSafeAreaInsets();
  const params = useLocalSearchParams() as Values;
  const incoming = JSON.stringify(params);
  const [seen, setSeen] = useState(incoming);
  const [v, setV] = useState<Values>(clean(params));
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [filtering, setFiltering] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  // فتح قسم أو تنبيه من شاشة أخرى يبدأ بحثًا جديدًا
  if (incoming !== seen) { setSeen(incoming); setV(clean(params)); setPlace(null); }
  useEffect(() => { if (params.focus) { const t = setTimeout(() => input.current?.focus(), 350); return () => clearTimeout(t); } }, [incoming, params.focus]);
  useEffect(() => {
    if (v.place && place?.id !== v.place) api<{ items: Place[] }>(`/places${query({ chain: v.place })}`).then((r) => { const p = r.items.at(-1); if (p) setPlace({ id: p.id, name: p.nameAr }); }, () => {});
  }, [v.place, place?.id]);

  const live = { ...v, q: useDebounced(v.q ?? "", 350) };
  const key = query(clean(live));
  const results = useInfiniteQuery({
    queryKey: ["search", key, me?.id], initialPageParam: null as string | null, getNextPageParam: (p: Page<ListingCard> & { total: number | null }) => p.nextCursor,
    queryFn: ({ pageParam }) => api<Page<ListingCard> & { total: number | null }>(`/listings${query({ ...clean(live), cursor: pageParam ?? undefined })}`),
  });
  const categories = useCatalog().data?.categories ?? [];
  const category = categories.find((x) => x.id === v.category);
  const root = category?.parentId ? categories.find((x) => x.id === category.parentId) : category;
  const set = (patch: Values) => setV((old) => clean({ ...old, ...patch }));
  const pickCategory = (id: string) => setV((old) => clean({ ...Object.fromEntries(Object.entries(old).filter(([k]) => !k.startsWith("f."))), category: id }));
  const filters = Object.keys(v).filter((k) => !["q", "category", "place", "sort", "currency"].includes(k)).length;
  const name = [v.q && `«${v.q}»`, category?.nameAr, place?.name && `في ${place.name}`].filter(Boolean).join(" ") || "كل الإعلانات";
  const save = useAction(() => api("/me/searches", "POST", { name: name.slice(0, 80), query: Object.fromEntries(Object.entries(clean(live)).filter(([k]) => k !== "sort")) }), () => { showToast("سننبّهك عند نشر إعلان جديد يطابق هذا البحث"); void registerPush(true); });
  const total = results.data?.pages[0].total ?? 0;
  const chips = root ? [{ id: "", nameAr: "كل الأقسام", icon: null }, root, ...categories.filter((x) => x.parentId === root.id)] : categories.filter((x) => !x.parentId);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ backgroundColor: c.surface, paddingTop: top + 8, paddingBottom: 10, paddingHorizontal: 16, gap: 8, borderBottomWidth: 1, borderColor: c.line }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: c.field, borderRadius: 14, paddingHorizontal: 12 }}>
          <Search size={20} color={c.muted} style={{ flexShrink: 0 }} />
          <TextInput ref={input} accessibilityLabel="ابحث عن سلعة" placeholder="سيارة، شقة، براد، موبايل…" placeholderTextColor={c.muted} value={v.q ?? ""} onChangeText={(q) => set({ q })} returnKeyType="search" clearButtonMode="while-editing" autoCorrect={false} style={{ flex: 1, minHeight: 48, color: c.ink, fontFamily: FONT.regular, fontSize: 16, writingDirection: "rtl" }} />
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}><PlacePicker anywhere value={place} onChange={(p) => { setPlace(p); set({ place: p?.id ?? "" }); }} /></View>
          <Btn kind="line" Icon={SlidersHorizontal} label={filters ? `تصفية (${filters})` : "تصفية"} onPress={() => setFiltering(true)} />
        </View>
      </View>
      <ListingGrid
        items={results.data?.pages.flatMap((p) => p.items)} error={results.error} refetch={() => void results.refetch()} refreshing={results.isRefetching && !results.isFetchingNextPage}
        next={{ more: results.hasNextPage, busy: results.isFetchingNextPage, failed: results.isFetchNextPageError, load: () => void results.fetchNextPage() }}
        header={
          <View style={{ gap: 10, paddingTop: 12 }}>
            <FlatList horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} data={chips} keyExtractor={(x) => x.id} renderItem={({ item }) => <Chip label={item.nameAr} on={(v.category ?? "") === item.id && item.id !== ""} onPress={() => pickCategory(item.id)} Icon={item.icon ? <CategoryIcon name={item.icon} size={18} color={v.category === item.id ? "#fff" : c.brand} /> : undefined} />} />
            <FlatList horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} data={Object.entries(SORTS)} keyExtractor={([k]) => k} renderItem={({ item: [k, label] }) => <Chip label={label} on={(v.sort ?? "newest") === k} onPress={() => set({ sort: k === "newest" ? "" : k })} />} />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, minHeight: 44 }}>
              <T color="muted" accessibilityLiveRegion="polite">{results.data ? countListings(total) : " "}</T>
              {Object.keys(clean(live)).some((k) => k !== "sort") && <Btn small kind="soft" Icon={BellPlus} label="نبّهني بالجديد" busy={save.isPending} onPress={() => gate(() => save.mutate(undefined))} />}
            </View>
          </View>
        }
        empty={<Empty title="ليس متاحًا بعد" text="احفظ هذا البحث وسننبّهك فور نشر إعلان مطابق، أو خفّف المرشّحات ووسّع المنطقة." action="مسح المرشّحات" onPress={() => { setPlace(null); setV({}); router.setParams({ category: undefined, price: undefined, focus: undefined, q: undefined }); }} />}
      />
      <Sheet open={filtering} onClose={() => setFiltering(false)} title="تصفية النتائج">
        {filtering && <Filters initial={v} fields={category?.fields.filter((f) => f.filter) ?? []} noCondition={root?.noCondition ?? false} onDone={(next) => { setV(clean({ q: v.q ?? "", category: v.category ?? "", place: v.place ?? "", sort: v.sort ?? "", ...next })); setFiltering(false); }} />}
      </Sheet>
    </View>
  );
}

function Filters({ initial, fields, noCondition, onDone }: { initial: Values; fields: FieldDef[]; noCondition: boolean; onDone: (v: Values) => void }) {
  const [v, setV] = useState<Values>(Object.fromEntries(Object.entries(initial).filter(([k]) => !["q", "category", "place", "sort"].includes(k))));
  const set = (k: string, x: string) => setV((old) => ({ ...old, [k]: x }));
  const range = (label: string, prefix: string) => (
    <View style={{ gap: 4 }}>
      <T bold>{label}</T>
      <View style={{ flexDirection: "row", gap: 8 }}>{(["min", "max"] as const).map((m) => <View key={m} style={{ flex: 1 }}><Field keyboardType="number-pad" placeholder={m === "min" ? "من" : "إلى"} accessibilityLabel={`${label} ${m === "min" ? "من" : "إلى"}`} value={v[prefix + m] ?? ""} onChangeText={(x) => set(prefix + m, x)} /></View>)}</View>
    </View>
  );
  const all = (o: object) => Object.entries(o) as [string, string][];
  return (
    <>
      {range("السعر", "")}
      <View style={{ flexDirection: "row", gap: 8 }}>{Object.entries(CURRENCIES).map(([k, x]) => <Chip key={k} label={x.hint} on={(v.currency ?? "SYP") === k} onPress={() => set("currency", k)} />)}</View>
      {fields.map((f) => <View key={f.key}>{f.type === "number" ? range(f.unit ? `${f.label} (${f.unit})` : f.label, `f.${f.key}.`) : <Select label={f.label} empty="الكل" value={v[`f.${f.key}`] ?? ""} options={(f.options ?? []).map((o) => [o, o])} onChange={(x) => set(`f.${f.key}`, x)} />}</View>)}
      {!noCondition && <Select label="الحالة" empty="الكل" value={v.condition ?? ""} options={all(CONDITIONS)} onChange={(x) => set("condition", x)} />}
      <Select label="طريقة التسعير" empty="الكل" value={v.price ?? ""} options={all(PRICE_TYPES)} onChange={(x) => set("price", x)} />
      <Chip label="إعلانات مع صور فقط" on={v.photos === "1"} onPress={() => set("photos", v.photos ? "" : "1")} />
      <Btn label="عرض النتائج" onPress={() => { const next = { ...v }; if (!next.min && !next.max && !initial.sort?.startsWith("price")) delete next.currency; onDone(next); }} />
      <Btn kind="line" label="مسح" onPress={() => onDone({})} />
    </>
  );
}
