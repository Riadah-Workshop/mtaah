/** مهمة يومية: حذف الصور غير المستخدمة وسجلات المشاهدات القديمة */
import { lt } from "drizzle-orm";
import { db, t } from "../src/db";
import { cleanupOrphanPhotos } from "../src/server/photos";

const photos = await cleanupOrphanPhotos();
const day = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
await db.delete(t.listingViews).where(lt(t.listingViews.day, day));
await db.delete(t.rateLimit).where(lt(t.rateLimit.lastRequest, Date.now() - 2 * 86_400_000));
console.log(`حُذفت ${photos} صورة غير مستخدمة`);
process.exit(0);
