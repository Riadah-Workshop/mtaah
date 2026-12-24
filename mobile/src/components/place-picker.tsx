import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft, ChevronRight, MapPin } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { normalizeArabic } from "@shared/format";
import type { Place } from "@shared/types";
import { api, query } from "@/lib/api";
import { useColors } from "@/lib/theme";
import { useDebounced } from "@/lib/use-debounced";
import { Field, Pending, Sheet, T } from "./ui";

export type PickedPlace = { id: string; name: string };
type Found = Place & { path?: string };

/** محافظة ثم مدينة ثم حي أو قرية، مع بحث في كل المستويات */
export function PlacePicker({ value, onChange, anywhere, invalid }: { value: PickedPlace | null; onChange: (p: PickedPlace | null) => void; anywhere?: boolean; invalid?: boolean }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [trail, setTrail] = useState<Place[]>([]);
  const [q, setQ] = useState("");
  const here = trail.at(-1);
  const needle = normalizeArabic(useDebounced(q, 250));
  const searching = !here && needle.length >= 2;
  const path = `/places${searching ? query({ search: needle }) : query({ parent: here?.id })}`;
  const { data, error, refetch } = useQuery({ queryKey: [path], queryFn: () => api<{ items: Found[] }>(path), enabled: open, staleTime: 86_400_000 });
  const items = (data?.items ?? []).filter((p) => searching || !needle || normalizeArabic(p.nameAr).includes(needle));

  const close = () => { setOpen(false); setTrail([]); setQ(""); };
  const choose = (p: PickedPlace | null) => { onChange(p); close(); };
  const row = { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 50, paddingHorizontal: 8 } as const;

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`المكان: ${value?.name ?? "غير محدد"}`} onPress={() => setOpen(true)} style={{ ...row, borderWidth: 1, borderColor: invalid ? c.bad : c.field, borderRadius: 14, backgroundColor: c.surface, paddingHorizontal: 14 }}>
        <MapPin size={20} color={c.brand} />
        <T numberOfLines={1} color={value ? "ink" : "muted"} style={{ flex: 1 }}>{value?.name ?? (anywhere ? "كل سوريا" : "اختر المحافظة ثم المدينة")}</T>
        <ChevronDown size={18} color={c.muted} />
      </Pressable>
      <Sheet open={open} onClose={close} title={here ? here.nameAr : "أين؟"} scroll={false}>
        <Field value={q} onChangeText={setQ} placeholder={here ? `ابحث في ${here.nameAr}` : "اكتب اسم مدينة أو حي أو قرية"} autoCorrect={false} />
        <FlatList
          style={{ flex: 1, marginTop: 8 }} keyboardShouldPersistTaps="handled" data={items} keyExtractor={(p) => p.id} initialNumToRender={20}
          ListHeaderComponent={
            <>
              {here && <Pressable accessibilityRole="button" style={row} onPress={() => { setTrail(trail.slice(0, -1)); setQ(""); }}><ChevronRight size={20} color={c.brand} /><T bold color="brand">رجوع</T></Pressable>}
              {!needle && here && <Pressable accessibilityRole="button" style={row} onPress={() => choose({ id: here.id, name: here.nameAr })}><T bold>{anywhere ? `كل ${here.nameAr}` : `${here.nameAr} (دون تحديد منطقة أدق)`}</T></Pressable>}
              {!needle && !here && anywhere && <Pressable accessibilityRole="button" style={row} onPress={() => choose(null)}><T bold>كل سوريا</T></Pressable>}
            </>
          }
          ListEmptyComponent={data ? <T color="muted" style={{ padding: 12 }}>لا توجد منطقة بهذا الاسم. جرّب اسمًا أقصر أو اختر المدينة الأقرب.</T> : <Pending error={error} retry={refetch} />}
          renderItem={({ item: p }) => (
            <Pressable accessibilityRole="button" style={row} onPress={() => { if (p.childCount && !searching) { setTrail([...trail, p]); setQ(""); } else choose({ id: p.id, name: p.nameAr }); }}>
              <View style={{ flex: 1 }}><T>{p.nameAr}</T>{p.path ? <T size={13} color="muted">{p.path}</T> : null}</View>
              {p.childCount > 0 && !searching && <ChevronLeft size={18} color={c.muted} />}
            </Pressable>
          )}
        />
      </Sheet>
    </>
  );
}
