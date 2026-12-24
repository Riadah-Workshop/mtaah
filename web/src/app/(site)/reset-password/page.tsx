import { ResetForm } from "@/components/auth-form";
import { Empty } from "@/components/ui";
import { flat } from "@/lib/query";

export const metadata = { title: "كلمة مرور جديدة", robots: { index: false } };

export default async function ResetPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = flat(await searchParams);
  return <div className="wrap max-w-md pt-8 md:pt-14">{token ? <ResetForm token={token} /> : <Empty title="الرابط غير صالح" text="انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا من صفحة الدخول." href="/login" action="صفحة الدخول" />}</div>;
}
