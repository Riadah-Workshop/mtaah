import { router, usePathname } from "expo-router";
import { View } from "react-native";
import { useColors } from "@/lib/theme";
import { Empty } from "./ui";

export function NeedLogin({ text }: { text: string }) {
  const c = useColors();
  const next = usePathname();
  return <View style={{ flex: 1, justifyContent: "center", backgroundColor: c.bg }}><Empty title="أهلًا بك في متاح" text={text} action="دخول أو إنشاء حساب" onPress={() => router.push({ pathname: "/login", params: { next } })} /></View>;
}
