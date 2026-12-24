import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { enabledProviders, env } from "@/lib/env";
import { flat, safeNext } from "@/lib/query";
import { currentUser } from "@/server/session";

export const metadata = { title: "الدخول أو إنشاء حساب", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = flat(await searchParams);
  if (await currentUser()) redirect(safeNext(next));
  return (
    <div className="wrap flex max-w-md flex-col pt-8 md:pt-14">
      <AuthForm next={safeNext(next)} providers={enabledProviders()} mailer={Boolean(env.smtp.url)} failed={Boolean(error)} />
    </div>
  );
}
