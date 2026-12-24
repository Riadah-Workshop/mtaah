import { randomUUID } from "node:crypto";
import { and, count, eq, isNull, lt } from "drizzle-orm";
import sharp from "sharp";
import { db, t } from "@/db";
import type { Photo } from "@shared/types";
import { ApiError, badRequest } from "./errors";
import { deleteObject, publicUrl, putObject } from "./storage";
import { WATERMARK_SVG } from "./watermark";

const MAX_BYTES = 15 * 1024 * 1024;

export const toPhoto = (p: { id: string; key: string; width: number; height: number }): Photo => ({
  id: p.id, url: publicUrl(`${p.key}.webp`), thumb: publicUrl(`${p.key}-t.webp`), width: p.width, height: p.height,
});

/** يصغّر الصورة ويضع علامة متاح ويزيل بيانات الموقع الجغرافي المخفية فيها. */
export async function processPhoto(input: Buffer) {
  const upright = await sharp(input, { limitInputPixels: 60_000_000, failOn: "error" }).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).toBuffer({ resolveWithObject: true });
  const { width, height } = upright.info;
  const markWidth = Math.round(Math.max(56, Math.min(width, height) * 0.16));
  const mark = await sharp(Buffer.from(WATERMARK_SVG), { density: 200 }).resize({ width: markWidth }).png().toBuffer();
  const pad = Math.round(markWidth * 0.2);
  const [full, thumb] = await Promise.all([
    width > markWidth * 2 && height > markWidth * 2
      ? sharp(upright.data).composite([{ input: mark, left: pad, top: height - Math.round(markWidth * 0.62) - pad }]).webp({ quality: 80 }).toBuffer()
      : sharp(upright.data).webp({ quality: 80 }).toBuffer(),
    sharp(upright.data).resize(560, 560, { fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer(),
  ]);
  return { full, thumb, width, height };
}

export async function uploadPhoto(userId: string, file: File): Promise<Photo> {
  if (file.size > MAX_BYTES) throw new ApiError(413, "too_large", "حجم الصورة أكبر من 15 ميغابايت");
  const [{ pending }] = await db.select({ pending: count() }).from(t.photos).where(and(eq(t.photos.userId, userId), isNull(t.photos.listingId)));
  if (pending >= 60) throw new ApiError(429, "rate_limited", "لديك صور كثيرة غير مستخدمة. انشر إعلانك أولًا.");
  const result = await processPhoto(Buffer.from(await file.arrayBuffer())).catch(() => {
    throw badRequest("تعذر قراءة الصورة. جرّب صورة بصيغة JPG أو PNG.");
  });
  const key = randomUUID();
  await Promise.all([putObject(`${key}.webp`, result.full), putObject(`${key}-t.webp`, result.thumb)]);
  const [row] = await db.insert(t.photos).values({ userId, key, width: result.width, height: result.height }).returning();
  return toPhoto(row);
}

export async function removePhotos(rows: { id: string; key: string }[]) {
  for (const row of rows) {
    await Promise.all([deleteObject(`${row.key}.webp`), deleteObject(`${row.key}-t.webp`)]);
    await db.delete(t.photos).where(eq(t.photos.id, row.id));
  }
}

/** يحذف الصور التي رُفعت ولم يُنشر إعلانها خلال يوم */
export async function cleanupOrphanPhotos() {
  const old = await db.select().from(t.photos).where(and(isNull(t.photos.listingId), lt(t.photos.createdAt, new Date(Date.now() - 86_400_000)))).limit(1000);
  await removePhotos(old);
  return old.length;
}
