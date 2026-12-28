import * as WebBrowser from "expo-web-browser";
import { Info } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { REVIEW, SOURCES, type SourceId } from "@shared/property-sources";
import { useColors } from "@/lib/theme";
import { T } from "./ui";

export const openPage = (url: string) => void WebBrowser.openBrowserAsync(url);

/** تنبيه ثابت في كل شاشات المرشد */
export function GuideNote() {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", gap: 12, backgroundColor: c["warn-soft"], borderRadius: 18, padding: 14 }}>
      <Info size={20} color={c.warn} />
      <T size={14} style={{ flex: 1 }}>معلومات عامة وليست استشارة قانونية، ولا تؤكد ملكية أي عقار. آخر مراجعة للمصادر {REVIEW.date.split("-").reverse().map(Number).join("/")}{REVIEW.lawyer ? `، وراجعها ${REVIEW.lawyer}.` : "، ولم يراجعها محامٍ بعد."}</T>
    </View>
  );
}

export function SourceLinks({ ids }: { ids: readonly SourceId[] }) {
  if (!ids.length) return <T size={14} color="muted">نصيحة عملية، بلا نص قانوني محدد.</T>;
  return (
    <View>
      {ids.map((id) => <Pressable key={id} accessibilityRole="link" onPress={() => openPage(SOURCES[id].url)} style={{ minHeight: 44, justifyContent: "center" }}><T bold size={14} color="brand">{SOURCES[id].title}</T></Pressable>)}
    </View>
  );
}

export function Numbered({ items }: { items: { title?: string; text: string }[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 14 }}>
      {items.map((s, i) => (
        <View key={s.text} style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }}><T bold size={14} color="brand">{i + 1}</T></View>
          <View style={{ flex: 1 }}>{s.title && <T bold>{s.title}</T>}<T color={s.title ? "muted" : "ink"}>{s.text}</T></View>
        </View>
      ))}
    </View>
  );
}

/** يقبل الأرقام العربية والفواصل */
export const toNumber = (s: string) => Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, ""));
