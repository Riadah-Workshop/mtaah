import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, View } from "react-native";
import type { ListingCard } from "@shared/types";
import { ListingGrid } from "@/components/listing-grid";
import { Chip, Empty, T } from "@/components/ui";
import { api, query } from "@/lib/api";
import { useCatalog } from "@/lib/hooks";

export default function TrendingScreen() {
  const [category, setCategory] = useState("");
  const catalog = useCatalog();
  const { data, error, refetch, isRefetching } = useQuery({ queryKey: ["trending", category], queryFn: () => api<{ items: ListingCard[] }>(`/trending${query({ category })}`) });
  const chips = [{ id: "", nameAr: "الكل" }, ...(catalog.data?.categories.filter((c) => !c.parentId) ?? [])];
  return (
    <ListingGrid
      ranked items={data?.items} error={error} refetch={() => void refetch()} refreshing={isRefetching}
      header={
        <View style={{ paddingTop: 12, gap: 10 }}>
          <T color="muted" style={{ paddingHorizontal: 16 }}>بحسب عدد من شاهدها في آخر سبعة أيام.</T>
          <FlatList horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} data={chips} keyExtractor={(c) => c.id} renderItem={({ item }) => <Chip label={item.nameAr} on={category === item.id} onPress={() => setCategory(item.id)} />} />
        </View>
      }
      empty={<Empty title="لا يوجد ترتيب هنا بعد" text="يظهر الإعلان في هذه القائمة عندما يبدأ الناس بمشاهدته." />}
    />
  );
}
