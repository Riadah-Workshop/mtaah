import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import type { ListingDetail, Place } from "@shared/types";
import { PostForm } from "@/components/post-form";
import { Pending } from "@/components/ui";
import { api, query } from "@/lib/api";

export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = useQuery({
    queryKey: ["edit", id], gcTime: 0,
    queryFn: async () => {
      const { listing: l } = await api<{ listing: ListingDetail }>(`/listings/${id}`);
      const place = (await api<{ items: Place[] }>(`/places${query({ chain: l.placeIds.at(-1) })}`)).items.at(-1);
      return {
        title: l.title, description: l.description, categoryId: l.categoryId, place: place ? { id: place.id, name: place.nameAr } : null, priceType: l.priceType, price: l.price ? String(l.price) : "", currency: l.currency,
        condition: l.condition ?? ("" as const), attributes: Object.fromEntries(Object.entries(l.rawAttributes).map(([k, v]) => [k, String(v)])), phone: l.phone ?? "", whatsapp: l.whatsapp, photos: l.photos,
      };
    },
  });
  return data ? <PostForm editId={Number(id)} saved={data} /> : <Pending error={error} retry={() => void refetch()} />;
}
