import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Ban, Bell, ChevronLeft, FileText, Heart, LogOut, MessageSquare, Scale, Search, Settings, ShieldCheck, TrendingUp, type LucideIcon } from "lucide-react-native";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatNumber, formatPrice } from "@shared/format";
import type { ListingCard } from "@shared/types";
import { Thumb } from "@/components/listing-card";
import { OwnerActions } from "@/components/owner-actions";
import { Avatar, Btn, Card, Logo, Pending, StatusTag, T, Title } from "@/components/ui";
import { API, api, authClient, queryClient } from "@/lib/api";
import { useMe } from "@/lib/hooks";
import { unregisterPush } from "@/lib/push";
import { useColors } from "@/lib/theme";

export default function AccountScreen() {
  const c = useColors();
  const { top } = useSafeAreaInsets();
  const { me, signedIn, loading, refetch } = useMe();
  const ads = useQuery({ queryKey: ["my-listings"], queryFn: () => api<{ items: (ListingCard & { moderationNote: string | null })[] }>("/me/listings"), enabled: signedIn });
  const signOut = async () => { await unregisterPush(); await authClient.signOut(); queryClient.clear(); };
  const row = (Icon: LucideIcon, label: string, onPress: () => void, badge?: number, bad?: boolean) => (
    <Pressable key={label} accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, opacity: pressed ? 0.6 : 1 })}>
      <Icon size={21} color={bad ? c.bad : c.brand} /><T bold color={bad ? "bad" : "ink"} style={{ flex: 1 }}>{label}</T>
      {badge ? <View style={{ backgroundColor: c.bad, borderRadius: 12, paddingHorizontal: 8 }}><T bold size={13} style={{ color: c.surface }}>{badge}</T></View> : null}
      {!bad && <ChevronLeft size={18} color={c.muted} />}
    </Pressable>
  );
  const go = (href: Href) => () => router.push(href);
  const page = (path: string) => () => void WebBrowser.openBrowserAsync(API + path);
  if (loading) return <Pending />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, paddingTop: top + 16, gap: 16 }} refreshControl={<RefreshControl refreshing={ads.isRefetching} onRefresh={() => { void ads.refetch(); void refetch(); }} tintColor={c.brand} />}>
      {signedIn ? (
        <Card style={{ flexDirection: "row", alignItems: "center" }}><Avatar name={me?.name ?? "م"} image={me?.image ?? null} size={60} /><View style={{ flex: 1 }}><Title>{me?.name ?? " "}</Title><T size={14} color="muted" numberOfLines={1}>{me?.email ?? " "}</T></View></Card>
      ) : (
        <Card style={{ alignItems: "center" }}><Logo width={120} /><T style={{ textAlign: "center" }}>سجّل الدخول لتنشر وتراسل وتحفظ ما يعجبك.</T><Btn label="دخول أو إنشاء حساب" onPress={go("/login")} style={{ alignSelf: "stretch" }} /></Card>
      )}
      {signedIn && (
        <View style={{ gap: 10 }}>
          <Title size={19}>إعلاناتي</Title>
          {!ads.data && <Pending error={ads.error} retry={() => void ads.refetch()} />}
          {ads.data?.items.length === 0 && <Card><T>ليس لديك إعلانات بعد. لديك شيء لا تستخدمه؟ اجعله متاحًا لغيرك.</T><Btn label="أضف إعلانك" onPress={go("/post")} /></Card>}
          {ads.data?.items.map((l) => (
            <Card key={l.id}>
              <Pressable accessibilityRole="link" onPress={go(`/listing/${l.id}`)} style={{ flexDirection: "row", gap: 12 }}>
                <Thumb photo={l.photo} style={{ width: 84, height: 84, borderRadius: 14, overflow: "hidden" }} />
                <View style={{ flex: 1, gap: 2 }}><T bold numberOfLines={2}>{l.title}</T><T bold color="brand">{formatPrice(l)}</T><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><StatusTag status={l.status} /><T size={13} color="muted">{formatNumber(l.views)} مشاهدة</T></View></View>
              </Pressable>
              {l.moderationNote && <T size={14} color="warn">ملاحظة الإدارة: {l.moderationNote}</T>}
              <OwnerActions id={l.id} title={l.title} status={l.status} />
            </Card>
          ))}
        </View>
      )}
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        {signedIn && [row(Bell, "الإشعارات", go("/account/notifications"), me?.unreadNotifications), row(Heart, "المفضلة", go("/account/favorites")), row(Search, "تنبيهات البحث", go("/account/searches")), row(Ban, "المحظورون", go("/account/blocked")), row(Settings, "الإعدادات", go("/account/settings"))]}
        {row(TrendingUp, "الأكثر مشاهدة", go("/trending"))}
        {row(Scale, "المرشد العقاري", go("/guide"))}
        {row(ShieldCheck, "نصائح الأمان", page("/safety"))}
        {row(FileText, "الشروط والخصوصية", page("/terms"))}
        {row(MessageSquare, "اتصل بنا", page("/contact"))}
        {signedIn && row(LogOut, "خروج", () => void signOut(), undefined, true)}
      </Card>
      <T size={13} color="muted" style={{ textAlign: "center" }}>متاح: سوق سوريا المجاني</T>
    </ScrollView>
  );
}
