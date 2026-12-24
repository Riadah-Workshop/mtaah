import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { ScrollView } from "react-native";
import { showToast } from "@/components/toast";
import { Card, Empty, IconBtn, Pending, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useAction } from "@/lib/hooks";

type Saved = { id: string; name: string; query: Record<string, string> };
export default function SearchesScreen() {
  const { data, error, refetch } = useQuery({ queryKey: ["searches"], queryFn: () => api<{ items: Saved[] }>("/me/searches"), staleTime: 0 });
  const del = useAction((id: string) => api(`/me/searches/${id}`, "DELETE"), () => { showToast("حُذف التنبيه"); void refetch(); });
  if (!data) return <Pending error={error} retry={() => void refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      {!data.items.length && <Empty title="لا توجد تنبيهات" text="ابحث عما تريده ثم اضغط «نبّهني بالجديد»، وسيصلك إشعار عند نشر إعلان مطابق." action="ابدأ البحث" onPress={() => router.push("/search")} />}
      {data.items.map((s) => <Card key={s.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 6 }}><T bold color="brand" accessibilityRole="link" style={{ flex: 1, paddingVertical: 10 }} onPress={() => router.push({ pathname: "/search", params: s.query })}>{s.name}</T><IconBtn Icon={Trash2} label={`حذف تنبيه ${s.name}`} color="bad" onPress={() => del.mutate(s.id)} /></Card>)}
    </ScrollView>
  );
}
