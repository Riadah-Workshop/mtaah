import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Bell, ChevronLeft, Scale, Search } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Home, ListingCard, Page } from "@shared/types";
import { CategoryIcon } from "@/components/category-icon";
import { Rail } from "@/components/listing-card";
import { ListingGrid } from "@/components/listing-grid";
import { Card, Empty, IconBtn, Logo, Mark, T, Title } from "@/components/ui";
import { api, query } from "@/lib/api";
import { useCatalog, useMe } from "@/lib/hooks";
import { useColors } from "@/lib/theme";

function Head({ title, onPress }: { title: string; onPress?: () => void }) {
  return <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, minHeight: 44 }}><Title size={20}>{title}</Title>{onPress && <Pressable accessibilityRole="link" onPress={onPress} hitSlop={10}><T bold color="brand">عرض الكل</T></Pressable>}</View>;
}

export default function HomeScreen() {
  const c = useColors();
  const { top } = useSafeAreaInsets();
  const { me } = useMe();
  const home = useQuery({ queryKey: ["home", me?.id], queryFn: () => api<Home>("/home") });
  const catalog = useCatalog();
  const latest = useInfiniteQuery({
    queryKey: ["latest", me?.id, home.dataUpdatedAt], enabled: Boolean(home.data), initialPageParam: null as string | null, getNextPageParam: (p: Page<ListingCard>) => p.nextCursor,
    initialData: home.data && { pages: [home.data.latest], pageParams: [null] }, queryFn: ({ pageParam }) => api<Page<ListingCard>>(`/listings${query({ cursor: pageParam ?? undefined })}`),
  });
  const seen = new Set<number>();
  const items = latest.data?.pages.flatMap((p) => p.items).filter((l) => !seen.has(l.id) && seen.add(l.id));

  const header = (
    <View style={{ gap: 20 }}>
      <View style={{ backgroundColor: c.deep, paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 20, overflow: "hidden" }}>
        <View style={{ position: "absolute", end: -50, top: 10 }}><Mark size={240} opacity={0.12} color="#ffffff" /></View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Logo white width={92} />
          {me && <View><IconBtn Icon={Bell} label={`الإشعارات${me.unreadNotifications ? `، ${me.unreadNotifications} جديد` : ""}`} color="accent" onPress={() => router.push("/account/notifications")} /></View>}
        </View>
        <Title size={27} style={{ color: "#fff", marginTop: 10 }}>كل ما تبحث عنه <Title size={27} color="accent">متاح</Title></Title>
        <T style={{ color: "#fff" }}>بيع واشترِ وبادل في كل سوريا، مجانًا ومن دون وسيط.</T>
        <Pressable accessibilityRole="search" accessibilityLabel="ابحث عن سلعة" onPress={() => router.push({ pathname: "/search", params: { focus: "1" } })} style={{ marginTop: 14, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.surface, borderRadius: 16, minHeight: 52, paddingHorizontal: 16 }}>
          <Search size={20} color={c.brand} /><T color="muted">سيارة، شقة، براد، موبايل…</T>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 8, rowGap: 14 }}>
        {catalog.data?.categories.filter((x) => !x.parentId).map((x) => (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/search", params: { category: x.id } })} style={({ pressed }) => ({ width: "25%", alignItems: "center", gap: 6, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }}><CategoryIcon name={x.icon} size={28} color={c.brand} /></View>
            <T bold size={13} style={{ textAlign: "center", lineHeight: 18, paddingHorizontal: 2 }}>{x.nameAr}</T>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="link" onPress={() => router.push("/guide")} style={{ paddingHorizontal: 16 }}>
        <Card style={{ flexDirection: "row", alignItems: "center" }}>
          <Scale size={28} color={c.brand} />
          <View style={{ flex: 1 }}><T bold>تشتري عقارًا أو تبيعه؟</T><T size={14} color="muted">افحص الطابو والوكالة والعقد، واعرف الضريبة وسعر المنطقة.</T></View>
          <ChevronLeft size={20} color={c.muted} />
        </Card>
      </Pressable>
      {home.data && home.data.trending.length > 0 && <View style={{ gap: 6 }}><Head title="الأكثر مشاهدة هذا الأسبوع" onPress={() => router.push("/trending")} /><Rail items={home.data.trending} ranked /></View>}
      {home.data && home.data.free.length > 0 && <View style={{ gap: 6 }}><Head title="متاح مجانًا" onPress={() => router.push({ pathname: "/search", params: { price: "free" } })} /><Rail items={home.data.free} /></View>}
      <Head title="متاح الآن" onPress={() => router.push("/search")} />
    </View>
  );
  return (
    <ListingGrid
      header={header} items={home.data ? items : undefined} error={home.error} refetch={() => void home.refetch()} refreshing={home.isRefetching}
      next={{ more: latest.hasNextPage, busy: latest.isFetchingNextPage, failed: latest.isFetchNextPageError, load: () => void latest.fetchNextPage() }}
      empty={<Empty title="كن أول من ينشر" text="لا توجد إعلانات بعد. أضف إعلانك الأول في أقل من دقيقتين." action="أضف إعلانك" onPress={() => router.push("/post")} />}
    />
  );
}
