import type { ReactElement } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import type { ListingCard as Card } from "@shared/types";
import { useColors } from "@/lib/theme";
import { ListingCard, padRow, useColumns } from "./listing-card";
import { Btn, Pending } from "./ui";

type Props = {
  items: Card[] | undefined; error: Error | null; refetch: () => void; refreshing?: boolean; header?: ReactElement; empty: ReactElement;
  next?: { more: boolean; busy: boolean; failed: boolean; load: () => void }; ranked?: boolean; bottom?: number;
};
export function ListingGrid({ items, error, refetch, refreshing = false, header, empty, next, ranked, bottom = 24 }: Props) {
  const c = useColors();
  const columns = useColumns();
  return (
    <FlatList
      key={columns} numColumns={columns} style={{ flex: 1, backgroundColor: c.bg }} data={padRow(items ?? [], columns)} keyExtractor={(l, i) => (l ? String(l.id) : `pad${i}`)}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }} contentContainerStyle={{ gap: 12, paddingBottom: bottom }} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refetch} tintColor={c.brand} colors={[c.brand]} />}
      ListHeaderComponent={header} ListEmptyComponent={items ? empty : <Pending error={error} retry={refetch} />}
      onEndReachedThreshold={0.6} onEndReached={() => { if (next?.more && !next.busy && !next.failed) next.load(); }}
      ListFooterComponent={next?.busy ? <Pending /> : next?.failed ? <View style={{ padding: 16 }}><Btn kind="line" label="تعذر التحميل، حاول مرة أخرى" onPress={next.load} /></View> : undefined}
      renderItem={({ item, index }) => (item ? <ListingCard listing={item} rank={ranked ? index + 1 : undefined} /> : <View style={{ flex: 1 }} />)}
    />
  );
}
