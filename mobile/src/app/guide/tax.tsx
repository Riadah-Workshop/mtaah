import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatNumber } from "@shared/format";
import { salesTax, TAX_KINDS, type TaxKind } from "@shared/property-money";
import { GuideNote, SourceLinks, toNumber } from "@/components/guide";
import { Select } from "@/components/select";
import { Card, Chip, Field, FormScreen, T, Title } from "@/components/ui";
import { useColors } from "@/lib/theme";

export default function TaxScreen() {
  const c = useColors();
  const [kind, setKind] = useState<TaxKind>("home");
  const [text, setText] = useState("");
  const [familyGift, setGift] = useState(false);
  const [discounted, setDiscounted] = useState(false);
  const value = toNumber(text);
  const r = salesTax({ kind, value, familyGift, discounted });
  const line = (label: string, n: number, strong = false) => <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 8, borderBottomWidth: strong ? 0 : StyleSheet.hairlineWidth, borderColor: c.line }}><T bold={strong} color={strong ? "ink" : "muted"} style={{ flexShrink: 1 }}>{label}</T><T bold size={strong ? 20 : 16} color={strong ? "brand" : "ink"}>{formatNumber(n)}</T></View>;
  return (
    <FormScreen>
      <T color="muted">تُحسب الضريبة على القيمة الرائجة التي تحددها المالية، لا على سعر العقد.</T>
      <Card>
        <Select label="نوع العقار" empty={TAX_KINDS.home.label} value={kind} options={Object.entries(TAX_KINDS).map(([k, t]) => [k, `${t.label} (${t.percent}%)`])} onChange={(x) => setKind((x || "home") as TaxKind)} />
        <Field label="القيمة الرائجة لدى المالية بالليرة" hint="تسأل عنها مديرية المالية برقم العقار، وهي غير سعر العقد." value={text && formatNumber(value)} onChangeText={(x) => setText(x.slice(0, 18))} keyboardType="number-pad" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {kind === "home" && <Chip label="الرقم يشمل تخفيض السكني 30%" on={discounted} onPress={() => setDiscounted(!discounted)} />}
          <Chip label="هبة للأبوين أو الأبناء أو الزوجين" on={familyGift} onPress={() => setGift(!familyGift)} />
        </View>
      </Card>
      {value > 0 && <Card style={{ gap: 0 }}><Title size={18}>التقدير بالليرة</Title>{r.base !== value && line("القيمة بعد تخفيض 30%", r.base)}{line(`ضريبة البيع${familyGift ? " (15% من النسبة)" : ` ${r.percent}%`}`, r.tax)}{line("رسم التسجيل 0.1%", r.registration)}{line("المجموع التقريبي", r.total, true)}</Card>}
      <Card style={{ gap: 6 }}>
        <Title size={18}>ما لا يشمله التقدير</Title>
        <T>الرسوم المحلية والطوابع وأجور المحامي، وغرامة 10% إن تأخر التصريح عن البيع أكثر من 30 يومًا.</T>
        <T>أُعلن في 2025 مشروع ضريبة جديد، ولم نجد ما يؤكد صدوره. اسأل مديرية المالية قبل الاعتماد على الرقم.</T>
        <SourceLinks ids={["salesTax", "resumed", "fees"]} />
      </Card>
      <GuideNote />
    </FormScreen>
  );
}
