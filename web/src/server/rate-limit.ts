import { sql } from "drizzle-orm";
import { db, t } from "@/db";
import { ApiError } from "./errors";

/** عدّاد بنافذة ثابتة محفوظ في قاعدة البيانات، فيعمل مع أكثر من خادم. */
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const now = Date.now();
  const expired = sql`${t.rateLimit.lastRequest} < ${now - windowSeconds * 1000}`;
  const [row] = await db
    .insert(t.rateLimit)
    .values({ id: `api:${key}`, key: `api:${key}`, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: t.rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${t.rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${t.rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: t.rateLimit.count });
  if (row.count > max) throw new ApiError(429, "rate_limited", "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.");
}
