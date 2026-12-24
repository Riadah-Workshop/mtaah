import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { countListings, timeAgo } from "@shared/format";
import type { ListingCard, Page, Review, Seller } from "@shared/types";
import { ListingGrid } from "@/components/listing-grid";
import { Avatar, Card, Empty, Pending, Stars, T, Title } from "@/components/ui";
import { BlockButton, ReviewButton } from "@/components/user-actions";
import { api, query } from "@/lib/api";
import { useMe } from "@/lib/hooks";

export default function UserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useMe();
  const user = useQuery({ queryKey: ["user", id, me?.id], queryFn: () => api<{ seller: Seller; reviews: Review[]; canReview: boolean }>(`/users/${id}`) });
  const blocked = useQuery({ queryKey: ["blocked"], queryFn: () => api<{ items: { id: string }[] }>("/me/blocked"), enabled: Boolean(me) });
  const listings = useInfiniteQuery({ queryKey: ["user-listings", id, me?.id], initialPageParam: null as string | null, getNextPageParam: (p: Page<ListingCard>) => p.nextCursor, queryFn: ({ pageParam }) => api<Page<ListingCard>>(`/listings${query({ seller: id, cursor: pageParam ?? undefined })}`) });
  if (!user.data) return <Pending error={user.error} retry={() => void user.refetch()} />;
  const { seller: s, reviews, canReview } = user.data;
  const isBlocked = blocked.data?.items.some((b) => b.id === id) ?? false;
  return (
    <ListingGrid
      items={listings.data?.pages.flatMap((p) => p.items)} error={listings.error} refetch={() => { void listings.refetch(); void user.refetch(); }} refreshing={listings.isRefetching && !listings.isFetchingNextPage}
      next={{ more: listings.hasNextPage, busy: listings.isFetchingNextPage, failed: listings.isFetchNextPageError, load: () => void listings.fetchNextPage() }}
      header={
        <View style={{ padding: 16, gap: 12 }}>
          <Card>
            <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
              <Avatar name={s.name} image={s.image} size={68} />
              <View style={{ flex: 1 }}><Title>{s.name}</Title><T size={14} color="muted">في متاح {timeAgo(s.joinedAt)} · {countListings(s.activeListings)}</T>{s.rating !== null && <T><Stars value={s.rating} /> {s.rating} من {s.ratingCount} تقييم</T>}</View>
            </View>
            {me?.id !== s.id && <View style={{ flexDirection: "row", gap: 8 }}>{canReview && <ReviewButton small sellerId={s.id} />}<BlockButton small id={s.id} blocked={isBlocked} /></View>}
          </Card>
          {reviews.slice(0, 5).map((r) => <Card key={r.id} style={{ gap: 2, padding: 12 }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><T bold>{r.author}</T><Stars value={r.rating} /></View>{r.comment ? <T>{r.comment}</T> : null}<T size={13} color="muted">{timeAgo(r.createdAt)}</T></Card>)}
        </View>
      }
      empty={<Empty title={isBlocked ? "حظرت هذا المستخدم" : "لا إعلانات متاحة الآن"} text={isBlocked ? "ارفع الحظر لترى إعلاناته من جديد." : "ليس لدى هذا البائع إعلانات منشورة حاليًا."} />}
    />
  );
}
