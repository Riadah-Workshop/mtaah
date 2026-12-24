import { notFound } from "next/navigation";
import { requireUser } from "./session";

export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role !== "admin") notFound();
  return user;
}
export const pageNumber = (v: string | undefined) => Math.min(Math.max(Math.trunc(Number(v)) || 1, 1), 10_000) - 1;
