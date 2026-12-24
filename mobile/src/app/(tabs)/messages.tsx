import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { timeAgo } from "@shared/format";
import type { ConversationItem } from "@shared/types";
import { NeedLogin } from "@/components/need-login";
import { Avatar, Empty, Pending, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useMe } from "@/lib/hooks";
import { useColors } from "@/lib/theme";

export default function MessagesScreen() {
  const c = useColors();
  const { signedIn, loading } = useMe();
  const { data, error, refetch, isRefetching } = useQuery({ queryKey: ["conversations"], queryFn: () => api<{ items: ConversationItem[] }>("/conversations"), enabled: signedIn, refetchInterval: 15_000, staleTime: 0 });
  if (loading) return <Pending />;
  if (!signedIn) return <NeedLogin text="سجّل الدخول لترى محادثاتك مع البائعين والمشترين." />;
  if (!data) return <Pending error={error} retry={() => void refetch()} />;
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: c.bg }} data={data.items} keyExtractor={(x) => x.id} refreshControl={<RefreshControl refreshing={isRefetching && !data} onRefresh={() => void refetch()} tintColor={c.brand} />}
      ListEmptyComponent={<Empty title="لا رسائل بعد" text="عندما تراسل بائعًا أو يراسلك مشترٍ ستظهر المحادثة هنا." action="تصفّح الإعلانات" onPress={() => router.push("/search")} />}
      renderItem={({ item: x }) => (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/messages/${x.id}`)} style={({ pressed }) => ({ flexDirection: "row", gap: 12, alignItems: "center", padding: 14, backgroundColor: pressed ? c.soft : c.surface, borderBottomWidth: 1, borderColor: c.line })}>
          <Avatar name={x.peer.name} image={x.peer.image} size={50} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{x.peer.name}</T><T size={12} color="muted">{timeAgo(x.lastAt)}</T></View>
            <T size={14} color="brand" numberOfLines={1}>{x.listing.title}</T>
            <T size={14} bold={x.unread > 0} color={x.unread ? "ink" : "muted"} numberOfLines={1}>{x.lastMessage}</T>
          </View>
          {x.unread > 0 && <View accessibilityLabel={`${x.unread} غير مقروء`} style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: c.fill, alignItems: "center", justifyContent: "center" }}><T bold size={12} style={{ color: "#fff" }}>{x.unread}</T></View>}
        </Pressable>
      )}
    />
  );
}
