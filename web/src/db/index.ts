import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const g = globalThis as unknown as { __mtaahDb?: Db };

/** تُستبدل قاعدة البيانات في الاختبارات بنسخة داخل الذاكرة */
export function setDb(db: Db) {
  g.__mtaahDb = db;
}

export function getDb(): Db {
  g.__mtaahDb ??= drizzle(new Pool({ connectionString: env.DATABASE_URL, max: 10 }), { schema }) as unknown as Db;
  return g.__mtaahDb;
}

export const db = new Proxy({} as Db, {
  get(_, key) {
    const real = getDb();
    const value = Reflect.get(real, key, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export * as t from "./schema";
