import { publicRoute } from "@/server/api";
import { z } from "zod";
import { db, t } from "@/db";
import { rateLimit } from "@/server/rate-limit";

const input = z.object({
  name: z.string().trim().min(2, "اكتب اسمك").max(80),
  email: z.email("البريد الإلكتروني غير صحيح"),
  body: z.string().trim().min(10, "اكتب رسالتك في 10 أحرف على الأقل").max(3000),
});
export const POST = publicRoute(async ({ req, ip }) => {
  await rateLimit(`contact:${ip}`, 5, 3600);
  await db.insert(t.contactMessages).values(input.parse(await req.json()));
});
