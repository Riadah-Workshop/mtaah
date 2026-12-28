import { IBMPlexSansArabic_400Regular } from "@expo-google-fonts/ibm-plex-sans-arabic/400Regular";
import { IBMPlexSansArabic_600SemiBold } from "@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold";
import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, I18nManager, Platform, useColorScheme, View, type ViewProps } from "react-native";
import { Toaster } from "@/components/toast";
import { authClient, queryClient } from "@/lib/api";
import { registerPush } from "@/lib/push";
import { FONT, useColors } from "@/lib/theme";

/** من يفتح رابط إعلان مباشرة يجد خلفه الشاشة الرئيسية */
export const unstable_settings = { initialRouteName: "(tabs)" };

I18nManager.allowRTL(true);
I18nManager.forceRTL(true);
if (Platform.OS === "web" && typeof document !== "undefined") { document.documentElement.dir = "rtl"; document.documentElement.lang = "ar"; }
void SplashScreen.preventAutoHideAsync();

/** روابط الإشعارات هي مسارات التطبيق نفسها، ولا يُفتح غيرها */
const openLink = (r: Notifications.NotificationResponse | null) => {
  const link = r?.notification.request.content.data?.link;
  if (typeof link === "string" && /^\/(listing|messages|account)/.test(link)) router.push(link as "/account");
};

export default function RootLayout() {
  const c = useColors();
  const dark = useColorScheme() === "dark";
  const [ready, fontError] = useFonts({ IBMPlexSansArabic_400Regular, IBMPlexSansArabic_600SemiBold });
  const userId = authClient.useSession().data?.user.id;

  useEffect(() => { if (ready || fontError) void SplashScreen.hideAsync(); }, [ready, fontError]);
  useEffect(() => { if (userId) void registerPush(false); }, [userId]);
  useEffect(() => {
    const app = AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
    if (Platform.OS === "web") return () => app.remove();
    openLink(Notifications.getLastNotificationResponse());
    const tapped = Notifications.addNotificationResponseReceivedListener(openLink);
    const got = Notifications.addNotificationReceivedListener(() => void queryClient.invalidateQueries({ queryKey: ["me"] }));
    return () => { app.remove(); tapped.remove(); got.remove(); };
  }, []);
  if (!ready && !fontError) return null;

  const base = dark ? DarkTheme : DefaultTheme;
  // نسخة المتصفح للتطوير تأخذ الاتجاه من هنا، والجوال من forceRTL
  const rtl = (Platform.OS === "web" ? { dir: "rtl" } : {}) as ViewProps;
  return (
    <QueryClientProvider client={queryClient}>
      <View style={{ flex: 1 }} {...rtl}>
      <ThemeProvider value={{ ...base, colors: { ...base.colors, primary: c.brand, background: c.bg, card: c.surface, text: c.ink, border: c.line, notification: c.bad } }}>
        <Stack screenOptions={{ headerTitleStyle: { fontFamily: FONT.bold }, headerBackButtonDisplayMode: "minimal", headerTransparent: false, headerStyle: { backgroundColor: c.surface }, headerTintColor: c.ink, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "متاح" }} />
          <Stack.Screen name="listing/[id]" options={{ title: "الإعلان" }} />
          <Stack.Screen name="user/[id]" options={{ title: "البائع" }} />
          <Stack.Screen name="messages/[id]" options={{ title: "المحادثة" }} />
          <Stack.Screen name="trending" options={{ title: "الأكثر مشاهدة" }} />
          <Stack.Screen name="guide/index" options={{ title: "المرشد العقاري" }} />
          <Stack.Screen name="guide/check" options={{ title: "فحص أوراق العقار" }} />
          <Stack.Screen name="guide/value" options={{ title: "سعر العقار في منطقتك" }} />
          <Stack.Screen name="guide/tax" options={{ title: "حاسبة ضريبة البيع" }} />
          <Stack.Screen name="edit" options={{ title: "تعديل الإعلان" }} />
          <Stack.Screen name="login" options={{ title: "الدخول إلى متاح", presentation: "modal" }} />
          <Stack.Screen name="account/favorites" options={{ title: "المفضلة" }} />
          <Stack.Screen name="account/searches" options={{ title: "تنبيهات البحث" }} />
          <Stack.Screen name="account/notifications" options={{ title: "الإشعارات" }} />
          <Stack.Screen name="account/blocked" options={{ title: "المحظورون" }} />
          <Stack.Screen name="account/settings" options={{ title: "الإعدادات" }} />
        </Stack>
        <Toaster />
        <StatusBar style="auto" />
      </ThemeProvider>
      </View>
    </QueryClientProvider>
  );
}
