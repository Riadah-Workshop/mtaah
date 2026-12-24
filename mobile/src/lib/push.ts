import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
}
let current: string | null = null;

/** ask: يطلب الإذن عند سبب واضح للمستخدم (تنبيه بحث أو رسالة)، لا عند فتح التطبيق */
export async function registerPush(ask: boolean) {
  if (Platform.OS === "web") return;
  try {
    if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("default", { name: "إشعارات متاح", importance: Notifications.AndroidImportance.HIGH });
    let { granted } = await Notifications.getPermissionsAsync();
    if (!granted && ask) ({ granted } = await Notifications.requestPermissionsAsync());
    if (!granted) return;
    const { data } = await Notifications.getExpoPushTokenAsync();
    await api("/me/push", "POST", { token: data });
    current = data;
  } catch (e) {
    console.warn("الإشعارات غير مهيأة على هذا الجهاز", e);
  }
}
export async function unregisterPush() {
  if (current) await api("/me/push", "DELETE", { token: current }).catch(() => {});
  current = null;
}
