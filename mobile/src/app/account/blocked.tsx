import { useQuery } from "@tanstack/react-query";
import { ScrollView } from "react-native";
import { Avatar, Card, Empty, Pending, T } from "@/components/ui";
import { BlockButton } from "@/components/user-actions";
import { api } from "@/lib/api";

export default function BlockedScreen() {
  const { data, error, refetch } = useQuery({ queryKey: ["blocked"], queryFn: () => api<{ items: { id: string; name: string; image: string | null }[] }>("/me/blocked") });
  if (!data) return <Pending error={error} retry={() => void refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      {!data.items.length && <Empty title="لم تحظر أحدًا" text="يمكنك حظر أي مستخدم من صفحته أو من المحادثة، فلا يستطيع مراسلتك." />}
      {data.items.map((u) => <Card key={u.id} style={{ flexDirection: "row", alignItems: "center" }}><Avatar name={u.name} image={u.image} /><T bold numberOfLines={1} style={{ flex: 1 }}>{u.name}</T><BlockButton small id={u.id} blocked /></Card>)}
    </ScrollView>
  );
}
