import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useEffect } from "react";
import { FlatList, Pressable } from "react-native";
import { timeAgo } from "@shared/format";
import type { NotificationItem } from "@shared/types";
import { Card, Empty, Pending, T } from "@/components/ui";
import { api, queryClient } from "@/lib/api";
import { useColors } from "@/lib/theme";

export default function NotificationsScreen() {
  const c = useColors();
  const { data, error, refetch } = useQuery({ queryKey: ["notifications"], queryFn: () => api<{ items: NotificationItem[] }>("/me/notifications"), staleTime: 0, gcTime: 0 });
  const fresh = data?.items.some((n) => !n.read);
  useEffect(() => { if (fresh) api("/me/notifications", "POST").then(() => queryClient.invalidateQueries({ queryKey: ["me"] }), () => {}); }, [fresh]);
  if (!data) return <Pending error={error} retry={() => void refetch()} />;
  return (
    <FlatList
      data={data.items} keyExtractor={(n) => n.id} contentContainerStyle={{ padding: 16, gap: 10 }}
      ListEmptyComponent={<Empty title="لا إشعارات بعد" text="ستصلك هنا تنبيهات البحث وانخفاض الأسعار وقرارات الإدارة على إعلاناتك." />}
      renderItem={({ item: n }) => <Pressable accessibilityRole="button" onPress={() => router.push(n.link as Href)}><Card style={{ gap: 2, borderStartWidth: n.read ? 1 : 4, borderStartColor: n.read ? c.line : c.brand }}><T bold>{n.title}</T><T color="muted">{n.body}</T><T size={13} color="muted">{timeAgo(n.createdAt)}</T></Card></Pressable>}
    />
  );
}
