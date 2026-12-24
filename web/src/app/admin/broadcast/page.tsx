import { BroadcastForm } from "@/components/admin-actions";
import { requireAdmin } from "@/server/require-admin";

export const metadata = { title: "إشعار للجميع" };

export default async function BroadcastPage() {
  await requireAdmin();
  return <><h1 className="text-2xl">إشعار للجميع</h1><p className="mb-4 text-muted">يصل داخل متاح وعلى جوال كل من سمح بالإشعارات. استخدمه للأخبار المهمة فقط.</p><BroadcastForm /></>;
}
