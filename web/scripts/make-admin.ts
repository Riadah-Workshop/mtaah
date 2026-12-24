/** يمنح حسابًا موجودًا صلاحية الإدارة: npm run db:admin -- name@example.com */
import { eq } from "drizzle-orm";
import { db, t } from "../src/db";

const email = process.argv[2]?.toLowerCase();
if (!email) throw new Error("اكتب البريد: npm run db:admin -- name@example.com");
const rows = await db.update(t.user).set({ role: "admin" }).where(eq(t.user.email, email)).returning({ id: t.user.id });
console.log(rows.length ? `أصبح ${email} مديرًا` : `لا يوجد حساب بالبريد ${email}. أنشئ الحساب من الموقع أولًا.`);
process.exit(rows.length ? 0 : 1);
