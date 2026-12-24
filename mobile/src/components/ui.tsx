import { Image } from "expo-image";
import { X, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import { LISTING_STATUS, type ListingStatus } from "@shared/catalog";
import { abs } from "@/lib/api";
import { LOGO, LOGO_WHITE, MARK } from "@/lib/logos";
import { FONT, useColors, type Colors } from "@/lib/theme";
import { useColorScheme } from "react-native";

type TProps = TextProps & { size?: number; bold?: boolean; color?: keyof Colors };
/** "left" تعني بداية السطر على الجوال: تنقلب يمينًا مع الواجهة العربية */
export function T({ size = 16, bold, color = "ink", style, ...props }: TProps) {
  const c = useColors();
  return <Text {...props} style={[{ fontFamily: bold ? FONT.bold : FONT.regular, fontSize: size, lineHeight: Math.round(size * 1.6), color: c[color], textAlign: Platform.OS === "web" ? undefined : "left", writingDirection: "rtl" }, style]} />;
}
export const Title = (p: TProps) => <T accessibilityRole="header" bold size={22} {...p} />;

type BtnProps = Omit<PressableProps, "style" | "children"> & { label: string; kind?: "fill" | "soft" | "line" | "bad"; Icon?: LucideIcon; busy?: boolean; style?: StyleProp<ViewStyle>; small?: boolean };
export function Btn({ label, kind = "fill", Icon, busy, small, style, disabled, ...props }: BtnProps) {
  const c = useColors();
  const [bg, fg, border] = { fill: [c.fill, "#ffffff", c.fill], soft: [c.soft, c.brand, c.soft], line: [c.surface, c.ink, c.field], bad: [c["bad-soft"], c.bad, c["bad-soft"]] }[kind];
  const off = busy || disabled;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(off), busy }} disabled={off} {...props} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: small ? 44 : 50, paddingHorizontal: small ? 12 : 18, borderRadius: 14, borderWidth: 1, borderColor: border, backgroundColor: bg, opacity: pressed || off ? 0.65 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : Icon && <Icon size={small ? 18 : 20} color={fg} />}
      <T bold size={small ? 14 : 16} numberOfLines={1} style={{ color: fg }}>{label}</T>
    </Pressable>
  );
}

export function IconBtn({ Icon, label, color = "ink", fill, onPress, bg, size = 44 }: { Icon: LucideIcon; label: string; color?: keyof Colors; fill?: boolean; onPress: () => void; bg?: string; size?: number }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: bg, opacity: pressed ? 0.6 : 1 })}><Icon size={22} color={c[color]} fill={fill ? c[color] : "none"} /></Pressable>;
}

export function Chip({ label, on, onPress, Icon }: { label: string; on?: boolean; onPress: () => void; Icon?: ReactNode }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: Boolean(on) }} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: on ? c.fill : c.field, backgroundColor: on ? c.fill : c.surface }}>
      {Icon}<T size={15} style={on && { color: "#ffffff" }}>{label}</T>
    </Pressable>
  );
}

export function Field({ label, error, hint, style, ...props }: TextInputProps & { label?: string; error?: string; hint?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 4 }}>
      {label && <T bold>{label}</T>}
      <TextInput accessibilityLabel={label ?? props.placeholder} placeholderTextColor={c.muted} selectionColor={c.brand} {...props} style={[{ minHeight: 50, borderWidth: 1, borderColor: error ? c.bad : c.field, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: c.surface, color: c.ink, fontFamily: FONT.regular, fontSize: 16, writingDirection: "rtl", textAlignVertical: props.multiline ? "top" : "center" }, style]} />
      {hint && <T size={13} color="muted">{hint}</T>}
      <Err>{error}</Err>
    </View>
  );
}
export const Err = ({ children }: { children?: string }) => (children ? <T bold size={14} color="bad" accessibilityRole="alert">{children}</T> : null);

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.surface, borderColor: c.line, borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, padding: 16, gap: 12 }, style]}>{children}</View>;
}

export function Logo({ width = 96, white }: { width?: number; white?: boolean }) {
  const dark = useColorScheme() === "dark";
  return <View accessible accessibilityRole="image" accessibilityLabel="متاح"><SvgXml xml={white || dark ? LOGO_WHITE : LOGO} width={width} height={(width * 302) / 600} /></View>;
}
export function Mark({ size, opacity = 1, color }: { size: number; opacity?: number; color?: string }) {
  const c = useColors();
  return <SvgXml xml={MARK.replace(/#1F3FBC/gi, color ?? c.brand)} width={size} height={size} opacity={opacity} />;
}

export function Avatar({ name, image, size = 44 }: { name: string; image: string | null; size?: number }) {
  const c = useColors();
  const round = { width: size, height: size, borderRadius: size / 2 };
  return image ? <Image source={abs(image)} style={round} /> : <View style={[round, { backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }]}><T bold color="brand" size={size * 0.42}>{[...name.trim()][0] ?? "م"}</T></View>;
}

export function StatusTag({ status }: { status: ListingStatus }) {
  const c = useColors();
  const [bg, fg] = { active: [c["ok-soft"], c.ok], sold: [c.soft, c.ink], hidden: [c.soft, c.ink], pending: [c["warn-soft"], c.warn], rejected: [c["bad-soft"], c.bad] }[status];
  return <View style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 10, alignSelf: "flex-start" }}><T bold size={13} style={{ color: fg }}>{status === "active" ? "✓ " : ""}{LISTING_STATUS[status]}</T></View>;
}
export const Stars = ({ value, size = 16 }: { value: number; size?: number }) => <T size={size} color="warn" accessibilityLabel={`${value} من 5`}>{"★".repeat(Math.round(value))}<T size={size} color="field">{"★".repeat(5 - Math.round(value))}</T></T>;

export function Empty({ title, text, action, onPress }: { title: string; text: string; action?: string; onPress?: () => void }) {
  return (
    <View style={{ alignItems: "center", padding: 32, gap: 8 }}>
      <Mark size={64} opacity={0.3} /><Title style={{ textAlign: "center" }}>{title}</Title><T color="muted" style={{ textAlign: "center" }}>{text}</T>
      {action && onPress && <Btn label={action} onPress={onPress} style={{ marginTop: 8 }} />}
    </View>
  );
}

/** حالتا التحميل والخطأ لكل شاشة */
export function Pending({ error, retry }: { error?: Error | null; retry?: () => void }) {
  const c = useColors();
  if (!error) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40 }}><ActivityIndicator size="large" color={c.brand} accessibilityLabel="جارٍ التحميل" /></View>;
  return <View style={{ flex: 1, justifyContent: "center" }}><Empty title="لم تكتمل العملية" text={error.message} action={retry && "حاول مرة أخرى"} onPress={retry} /></View>;
}

/** شاشة نموذج: تمرير مع لوحة المفاتيح */
export function FormScreen({ children }: { children: ReactNode }) {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: bottom + 32, width: "100%", maxWidth: 640, alignSelf: "center" }}>{children}</ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Sheet({ open, onClose, title, children, scroll = true }: { open: boolean; onClose: () => void; title: string; children: ReactNode; scroll?: boolean }) {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable accessibilityLabel="إغلاق" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(8,12,28,0.6)" }]} />
        <View accessibilityViewIsModal style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "88%", ...(scroll ? {} : { height: "88%" }), width: "100%", maxWidth: 640, alignSelf: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
            <Title size={18} style={{ flex: 1 }}>{title}</Title><IconBtn Icon={X} label="إغلاق" onPress={onClose} />
          </View>
          {scroll ? <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: bottom + 20 }}>{children}</ScrollView> : <View style={{ flex: 1, padding: 16, paddingBottom: bottom }}>{children}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
