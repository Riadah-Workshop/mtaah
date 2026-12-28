import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db, t } from "@/db";
import type { Currency } from "@shared/catalog";
import { VALUE_TYPES } from "@shared/property-money";
import type { MarketValue, ValueEstimate } from "@shared/types";
import { placeChain } from "./catalog";
import { badRequest, notFound } from "./errors";

const L = t.listings;
/** أقل من هذا لا يصف سوقًا، بل يصف بائعًا أو اثنين */
const MIN_LISTINGS = 5;
const MIN_SELLERS = 3;
const MAX_AGE_DAYS = 365;

const area = sql`(case when ${L.attributes} ->> 'area' ~ '^[0-9]{1,9}$' then (${L.attributes} ->> 'area')::numeric end)`;

/** سعر الوحدة المعروض في أضيق منطقة تكفي إعلاناتها، ثم المدينة ثم المحافظة */
export async function marketValue(type: string, placeId: string): Promise<MarketValue> {
  const kind = Object.hasOwn(VALUE_TYPES, type) ? VALUE_TYPES[type] : undefined;
  if (!kind) throw badRequest("اختر نوع العقار");
  const chain = await placeChain(placeId);
  if (!chain.length) throw notFound("المنطقة المختارة غير موجودة");
  const columns = [L.governorateId, L.cityId, L.areaId];
  const each = sql`${L.price} * ${kind.unit}::numeric / ${area}`;
  const at = (p: number) => sql<number>`round(percentile_cont(${sql.raw(String(p))}) within group (order by ${each}))::float8`;

  const estimates: ValueEstimate[] = [];
  for (let i = chain.length - 1; i >= 0 && estimates.length < 2; i--) {
    const rows = await db
      .select({ currency: L.currency, listings: sql<number>`count(*)::int`, sellers: sql<number>`count(distinct ${L.userId})::int`, low: at(0.25), mid: at(0.5), high: at(0.75) })
      .from(L)
      .where(and(
        eq(columns[i], chain[i].id), eq(L.categoryId, kind.category), inArray(L.status, ["active", "sold"]), inArray(L.priceType, ["fixed", "negotiable"]),
        gte(L.createdAt, new Date(Date.now() - MAX_AGE_DAYS * 86_400_000)), sql`${L.price} > 0`, sql`${area} >= 5`,
        sql`${L.attributes} @> ${JSON.stringify({ deal: "للبيع", ...(kind.use && { use: kind.use }) })}::jsonb`,
      ))
      .groupBy(L.currency);
    for (const { sellers, ...r } of rows)
      if (r.listings >= MIN_LISTINGS && sellers >= MIN_SELLERS && !estimates.some((e) => e.currency === r.currency)) estimates.push({ ...r, currency: r.currency as Currency, place: chain[i].nameAr });
  }
  return { place: chain.at(-1)!.nameAr, governorateId: chain[0].id, unit: kind.unit, estimates };
}
