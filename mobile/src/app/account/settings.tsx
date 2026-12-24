import { router } from "expo-router";
import { useState } from "react";
import type { Me } from "@shared/types";
import { showToast } from "@/components/toast";
import { Btn, Card, Field, FormScreen, Pending, Sheet, T, Title } from "@/components/ui";
import { api, authClient, queryClient } from "@/lib/api";
import { useAction, useMe } from "@/lib/hooks";

export default function SettingsScreen() {
  const { me } = useMe();
  return me ? <SettingsForm key={me.id} me={me} /> : <Pending />;
}

function SettingsForm({ me }: { me: Me }) {
  const [name, setName] = useState(me.name);
  const [phone, setPhone] = useState(me.phone ?? "");
  const [asking, setAsking] = useState(false);
  const save = useAction(() => api("/me", "PATCH", { name, phone }), () => { showToast("حُفظت بياناتك"); void queryClient.invalidateQueries({ queryKey: ["me"] }); }, true);
  const del = useAction(() => api("/me", "DELETE"), async () => { setAsking(false); await authClient.signOut().catch(() => {}); queryClient.clear(); router.dismissTo("/"); showToast("حُذف حسابك وكل بياناته"); });
  const err = (f: string) => (save.error?.field === f ? save.error.message : undefined);
  return (
    <FormScreen>
      <Card>
        <Field label="الاسم الظاهر للناس" value={name} onChangeText={setName} maxLength={50} error={err("name")} />
        <Field label="رقم الجوال" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={err("phone")} hint="يُملأ تلقائيًا في إعلاناتك الجديدة، ولا يظهر في صفحتك." />
        <Btn label="حفظ" busy={save.isPending} onPress={() => save.mutate(undefined)} />
      </Card>
      <Card>
        <Title size={18}>حذف الحساب</Title>
        <T color="muted">يُحذف حسابك وإعلاناتك وصورك ورسائلك فورًا، ولا يمكن استعادتها.</T>
        <Btn kind="bad" label="حذف الحساب نهائيًا" onPress={() => setAsking(true)} />
      </Card>
      <Sheet open={asking} onClose={() => setAsking(false)} title="حذف حسابك نهائيًا؟">
        <T>لن تستطيع استعادة أي شيء بعد الحذف. هل أنت متأكد؟</T>
        <Btn kind="bad" label="نعم، احذف حسابي" busy={del.isPending} onPress={() => del.mutate(undefined)} />
        <Btn kind="line" label="تراجع" onPress={() => setAsking(false)} />
      </Sheet>
    </FormScreen>
  );
}
