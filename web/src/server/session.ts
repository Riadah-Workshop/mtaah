import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

export type SessionUser = { id: string; name: string; email: string; image: string | null; role: string };

export async function userFromHeaders(h: Headers): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: h });
  if (!session || session.user.banned) return null;
  const { id, name, email, image, role } = session.user;
  return { id, name, email, image: image ?? null, role: role ?? "user" };
}

export const currentUser = cache(async () => userFromHeaders(await headers()));

export async function requireUser(next: string) {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
