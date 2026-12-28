import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { CURRENCIES } from "@shared/catalog";
import { countListings, formatNumber } from "@shared/format";
import { PUBLISHED_PRICES, searchLinks, unitName, VALUE_TYPES } from "@shared/property-money";
import type { MarketValue } from "@shared/types";
import { GuideNote, openPage, SourceLinks, toNumber } from "@/components/guide";
import { PlacePicker, type PickedPlace } from "@/components/place-picker";
import { Select } from "@/components/select";
import { Btn, Card, Field, FormScreen, Pending, T, Title } from "@/components/ui";
import { api, query } from "@/lib/api";

export default function ValueScreen() {
  const start = useLocalSearchParams<{ type?: string; place?: string; name?: string }>();
  const [type, setType] = useState(start.type && Object.hasOwn(VALUE_TYPES, start.type) ? start.type : "apartments");
  const [place, setPlace] = useState<PickedPlace | null>(start.place && start.name ? { id: start.place, name: start.name } : null);
  const [size, setSize] = useState("");
  const { data: v, error, refetch } = useQuery({ queryKey: ["guide-value", type, place?.id], queryFn: () => api<MarketValue>(`/guide/value${query({ type, place: place?.id })}`), enabled: Boolean(place) });
  const area = toNumber(size);
  const published = type === "apartments" && v ? PUBLISHED_PRICES[v.governorateId] : undefined;
  const links = place && searchLinks(type, place.name);
  return (
    <FormScreen>
      <T color="muted">نحسبه من إعلانات البيع في متاح، ولا نخلط بين أنواع العقار ولا بين الليرة والدولار.</T>
      <Card>
        <Select label="نوع العقار" empty="شقة" value={type} options={Object.entries(VALUE_TYPES).map(([k, t]) => [k, t.label])} onChange={(x) => setType(x || "apartments")} />
        <View style={{ gap: 4 }}><T bold>المنطقة</T><PlacePicker value={place} onChange={setPlace} /></View>
        <Field label="المساحة بالمتر المربع (اختياري)" value={size} onChangeText={setSize} keyboardType="number-pad" maxLength={9} />
      </Card>
      {place && !v && <Pending error={error} retry={() => void refetch()} />}
      {v?.estimates.map((e) => {
        const money = (n: number) => `${formatNumber(n)} ${CURRENCIES[e.currency].label}`;
        return (
          <Card key={e.currency} style={{ gap: 4 }}>
            <T bold>سعر {unitName(v.unit)} في {e.place}</T>
            <Title size={28} color="brand">{money(e.mid)}</Title>
            <T>أغلب المعروض بين {money(e.low)} و{money(e.high)}.</T>
            {area > 0 && <T bold>لمساحة {formatNumber(area)} م²: نحو {money((e.mid * area) / v.unit)}.</T>}
            <T size={14} color="muted">من {countListings(e.listings)} في متاح خلال آخر سنة{e.place !== v.place && `. إعلانات ${v.place} لا تكفي، فوسّعنا النطاق`}. هذا سعر معروض، والثمن النهائي يتغير بعد التفاوض.</T>
          </Card>
        );
      })}
      {v && !v.estimates.length && <Card style={{ gap: 4 }}><Title size={18}>الإعلانات لا تكفي لتقدير السعر</Title><T>نحتاج إلى 5 إعلانات على الأقل من 3 بائعين، ولم نجد هذا العدد في {v.place} وما حولها. ابحث في المصادر أدناه، أو اسأل أكثر من مكتب عقاري في المنطقة.</T></Card>}
      {published && <Card style={{ gap: 4 }}><Title size={18}>مؤشر من خارج متاح</Title><T>وسيط سعر متر الشقق المعروضة في {published.city}: {formatNumber(published.usd)} دولار{published.note && ` (${published.note})`}.</T><SourceLinks ids={["prices"]} /></Card>}
      {links && <Card><Title size={18}>ابحث عن أسعار أخرى</Title><View style={{ flexDirection: "row", gap: 8 }}><Btn small style={{ flex: 1 }} kind="line" label="بحث Google" onPress={() => openPage(links.google)} /><Btn small style={{ flex: 1 }} kind="line" label="بحث Facebook" onPress={() => openPage(links.facebook)} /></View></Card>}
      <GuideNote />
    </FormScreen>
  );
}
