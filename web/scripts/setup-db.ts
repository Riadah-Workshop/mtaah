/** ينشئ الجداول ويملأ الأقسام والمناطق. آمن للتشغيل مع كل نشر. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import type { Db } from "../src/db";
import * as schema from "../src/db/schema";
import { seedCategories, seedLocations } from "../src/db/seed";
import { env } from "../src/lib/env";

const root = path.join(import.meta.dirname, "..");
const pool = new Pool({ connectionString: env.DATABASE_URL });
const db = drizzle(pool, { schema });
await migrate(db, { migrationsFolder: path.join(root, "drizzle") });
await seedCategories(db as unknown as Db);
const locations = JSON.parse(await readFile(path.join(root, "../data/syria-locations.json"), "utf8"));
await seedLocations(db as unknown as Db, locations);
console.log(`جاهز: ${locations.length} منطقة`);
await pool.end();
