import { router, type Href } from "expo-router";
import { Calculator, ChartNoAxesColumn, ChevronDown, ChevronLeft, ChevronUp, FileSearch, type LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { askGuide, DOCUMENTS, STEPS, TOPICS } from "@shared/property-guide";
import { GuideNote, Numbered, SourceLinks } from "@/components/guide";
import { Card, Chip, Field, FormScreen, T, Title } from "@/components/ui";
import { useColors } from "@/lib/theme";

const TOOLS: [href: Href, Icon: LucideIcon, title: string, text: string][] = [
  ["/guide/check", FileSearch, "افحص أوراق العقار", "تعرف ما يمنع البيع وما الذي تفعله."],
  ["/guide/value", ChartNoAxesColumn, "اعرف سعر المنطقة", "سعر المتر أو الدونم من الإعلانات."],
  ["/guide/tax", Calculator, "احسب ضريبة البيع", "وفق القانون 15 لعام 2021."],
];

export default function GuideScreen() {
  const c = useColors();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const [side, setSide] = useState<keyof typeof STEPS>("buyer");
  const asked = q.trim().length > 2;
  const found = asked ? askGuide(q) : TOPICS;
  return (
    <FormScreen>
      <T color="muted">ما الذي تثبته أوراق العقار، وما الذي ينقصها، وكم الضريبة والسعر.</T>
      {TOOLS.map(([href, Icon, title, text]) => (
        <Pressable key={title} accessibilityRole="link" onPress={() => router.push(href)}>
          <Card style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }}><Icon size={24} color={c.brand} /></View>
            <View style={{ flex: 1 }}><T bold>{title}</T><T size={14} color="muted">{text}</T></View>
            <ChevronLeft size={20} color={c.muted} />
          </Card>
        </Pressable>
      ))}
      <GuideNote />
      <Title size={20}>اسأل المرشد</Title>
      <Field accessibilityLabel="اكتب سؤالك" value={q} onChangeText={(x) => { setQ(x); setOpen(""); }} maxLength={200} placeholder="مثال: هل تكفي الوكالة لنقل الملكية؟" />
      {asked && !found.length && <Card><T>لا أعرف جواب هذا السؤال، ولن أخمّن في أمر قانوني. جرّب كلمات أخرى، أو اسأل محاميًا أو مديرية المصالح العقارية.</T></Card>}
      <Card style={{ gap: 0, paddingVertical: 4 }}>
        {found.map((t, i) => {
          const on = open ? open === t.id : asked && i === 0;
          const Arrow = on ? ChevronUp : ChevronDown;
          return (
            <View key={t.id}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setOpen(on ? "-" : t.id)} style={{ minHeight: 50, flexDirection: "row", alignItems: "center", gap: 8 }}><T bold style={{ flex: 1 }}>{t.q}</T><Arrow size={18} color={c.muted} /></Pressable>
              {on && <View style={{ gap: 4, paddingBottom: 12 }}><T>{t.a}</T><SourceLinks ids={t.sources} /></View>}
            </View>
          );
        })}
      </Card>
      <Title size={20}>خطوات البيع والشراء</Title>
      <View style={{ flexDirection: "row", gap: 8 }}><Chip label="أنا مشترٍ" on={side === "buyer"} onPress={() => setSide("buyer")} /><Chip label="أنا بائع" on={side === "seller"} onPress={() => setSide("seller")} /></View>
      <Card><Numbered items={STEPS[side]} /></Card>
      <Title size={20}>الوثائق من الأقوى إلى الأضعف</Title>
      {DOCUMENTS.map((d) => <Card key={d.title} style={{ gap: 4 }}><T bold size={18}>{d.title}</T><T>تثبت: {d.proves}</T><T>الخطر: {d.risk}</T><SourceLinks ids={[d.source]} /></Card>)}
    </FormScreen>
  );
}
