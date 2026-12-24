import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";
import type { ListingCard } from "@shared/types";
import { ListingGrid } from "@/components/listing-grid";
import { Empty } from "@/components/ui";
import { api } from "@/lib/api";

export default function FavoritesScreen() {
  const { data, error, refetch, isRefetching } = useQuery({ queryKey: ["favorites"], queryFn: () => api<{ items: ListingCard[] }>("/me/favorites") });
  return <ListingGrid header={<View style={{ height: 4 }} />} items={data?.items} error={error} refetch={() => void refetch()} refreshing={isRefetching} empty={<Empty title="مفضلتك فارغة" text="اضغط القلب على أي إعلان ليُحفظ هنا، وسننبّهك إذا انخفض سعره." action="تصفّح الإعلانات" onPress={() => router.push("/search")} />} />;
}
