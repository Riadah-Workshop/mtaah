import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import sharp from "sharp";
import { setDb, t, type Db } from "@/db";
import * as schema from "@/db/schema";
import { seedCategories, seedLocations, type LocationRow } from "@/db/seed";
import type { ListingInput } from "@/server/listings";

/** قاعدة Postgres حقيقية داخل الذاكرة لكل ملف اختبار */
export async function testDb(): Promise<Db> {
  const real = drizzle(new PGlite({ extensions: { pg_trgm } }), { schema });
  await migrate(real, { migrationsFolder: path.join(import.meta.dirname, "../drizzle") });
  const db = real as unknown as Db;
  setDb(db);
  await seedCategories(db);
  const all: LocationRow[] = JSON.parse(readFileSync(path.join(import.meta.dirname, "../../data/syria-locations.json"), "utf8"));
  const cities = new Set(all.filter((r) => r.parentId === "damascus" || r.parentId === "rif-dimashq").map((r) => r.id));
  await seedLocations(db, all.filter((r) => r.type === "governorate" || cities.has(r.id) || cities.has(r.parentId ?? "")));
  return db;
}

export const addUser = async (db: Db, id: string, role = "user") => { await db.insert(t.user).values({ id, name: id, email: `${id}@example.com`, role }); return id; };

export const listing = (over: Partial<ListingInput> = {}): ListingInput => ({
  title: "كيا ريو 2015 نظيفة", description: "سيارة بحالة ممتازة، فحص كامل.", categoryId: "cars", placeId: "damascus", priceType: "negotiable", price: 90000,
  currency: "SYP", condition: "good", attributes: { deal: "للبيع", make: "كيا", year: "2015", km: "120000" }, ...over,
});

export const image = (width = 2400, height = 1800) => sharp({ create: { width, height, channels: 3, background: "#889" } }).jpeg().withExif({ IFD0: { Make: "سري" } }).toBuffer();
