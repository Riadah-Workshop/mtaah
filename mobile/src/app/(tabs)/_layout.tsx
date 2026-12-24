import { Tabs } from "expo-router";
import { House, MessageCircle, Plus, Search, UserRound } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMe } from "@/lib/hooks";
import { FONT, useColors } from "@/lib/theme";

export default function TabsLayout() {
  const c = useColors();
  const { me } = useMe();
  const { bottom } = useSafeAreaInsets();
  const badge = (n?: number) => (n ? (n > 99 ? "99+" : n) : undefined);
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.brand, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 18 }, tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 60 + bottom, paddingTop: 4 }, tabBarBadgeStyle: { backgroundColor: c.bad, color: c.surface, fontFamily: FONT.bold } }}>
      <Tabs.Screen name="index" options={{ title: "الرئيسية", tabBarIcon: ({ color }) => <House size={24} color={color} /> }} />
      <Tabs.Screen name="search" options={{ title: "البحث", tabBarIcon: ({ color }) => <Search size={24} color={color} /> }} />
      <Tabs.Screen name="post" options={{ title: "أضف إعلانك", headerShown: true, headerTitleStyle: { fontFamily: FONT.bold }, tabBarIcon: () => <View style={{ width: 46, height: 30, borderRadius: 15, backgroundColor: c.fill, alignItems: "center", justifyContent: "center" }}><Plus size={22} color="#fff" /></View> }} />
      <Tabs.Screen name="messages" options={{ title: "الرسائل", headerShown: true, headerTitleStyle: { fontFamily: FONT.bold }, tabBarBadge: badge(me?.unreadMessages), tabBarIcon: ({ color }) => <MessageCircle size={24} color={color} /> }} />
      <Tabs.Screen name="account" options={{ title: "حسابي", tabBarBadge: badge(me?.unreadNotifications), tabBarIcon: ({ color }) => <UserRound size={24} color={color} /> }} />
    </Tabs>
  );
}
