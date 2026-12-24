import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";
export const GET = () => db.execute(sql`select 1`).then(() => Response.json({ ok: true }), () => Response.json({ ok: false }, { status: 503 }));
