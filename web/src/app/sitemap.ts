import { desc, eq, isNull } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { db, t } from "@/db";
import { env } from "@/lib/env";
import { PAGES } from "@/lib/pages";
import { getCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

// الحد الأقصى للملف الواحد 50 ألف رابط؛ الأحدث أولى بالفهرسة
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, places, listings] = await Promise.all([
    getCategories(),
    db.select({ id: t.locations.id }).from(t.locations).where(isNull(t.locations.parentId)),
    db.select({ id: t.listings.id, at: t.listings.updatedAt }).from(t.listings).where(eq(t.listings.status, "active")).orderBy(desc(t.listings.id)).limit(45_000),
  ]);
  const roots = categories.filter((c) => !c.parentId);
  const url = (path: string) => ({ url: `${env.APP_URL}${path}` });
  return [
    url("/"), url("/trending"), url("/search"), ...["", "/check", "/value", "/tax"].map((p) => url(`/guide${p}`)), url("/contact"), ...PAGES.map((p) => url(`/${p.slug}`)),
    ...categories.map((c) => url(`/search?category=${c.id}`)), ...places.map((p) => url(`/search?place=${p.id}`)),
    ...roots.flatMap((c) => places.map((p) => url(`/search?category=${c.id}&amp;place=${p.id}`))),
    ...listings.map((l) => ({ ...url(`/listing/${l.id}`), lastModified: l.at })),
  ];
}
