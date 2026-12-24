import { useEffect, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/lib/theme";
import { T } from "./ui";

let show: (text: string) => void = () => {};
export const showToast = (text: string) => { show(text); AccessibilityInfo.announceForAccessibility(text); };

export function Toaster() {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  const [text, setText] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    show = (t) => { setText(t); clearTimeout(timer); timer = setTimeout(() => setText(""), 4000); };
    return () => { clearTimeout(timer); show = () => {}; };
  }, []);
  if (!text) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: bottom + 80, alignItems: "center" }}>
      <View style={{ backgroundColor: c.ink, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 12 }}><T bold style={{ color: c.bg, textAlign: "center" }}>{text}</T></View>
    </View>
  );
}
