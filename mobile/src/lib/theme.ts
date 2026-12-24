import { useColorScheme } from "react-native";

// القيم نفسها في web/src/app/globals.css، ويتحقق اختبار التباين من تطابقها
export const LIGHT = {
  bg: "#f5f7fc", surface: "#ffffff", ink: "#131a33", muted: "#56607d", line: "#dde2ef", field: "#7d87a5",
  brand: "#1f3fbc", fill: "#1f3fbc", soft: "#e9edfc", deep: "#152c85", accent: "#ffb52e",
  ok: "#17693b", "ok-soft": "#e2f5ea", warn: "#8f4a00", "warn-soft": "#fff1d6", bad: "#b3261e", "bad-soft": "#fdeceb",
};
export type Colors = typeof LIGHT;
export const DARK: Colors = {
  bg: "#0c1122", surface: "#151c34", ink: "#edf0fb", muted: "#a6b0cd", line: "#2a3355", field: "#7480a8",
  brand: "#8fa4f5", fill: "#3f5fe0", soft: "#202b55", deep: "#152c85", accent: "#ffb52e",
  ok: "#7fdca5", "ok-soft": "#16362a", warn: "#ffc967", "warn-soft": "#3b2d12", bad: "#ff9d96", "bad-soft": "#43201f",
};
export const useColors = () => (useColorScheme() === "dark" ? DARK : LIGHT);
export const FONT = { regular: "IBMPlexSansArabic_400Regular", bold: "IBMPlexSansArabic_600SemiBold" };
