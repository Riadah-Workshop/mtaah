import { publicRoute } from "@/server/api";
import { rateLimit } from "@/server/rate-limit";
import { marketValue } from "@/server/valuation";

export const GET = publicRoute(async ({ url, ip }) => {
  await rateLimit(`value:${ip}`, 60, 60);
  return marketValue(url.searchParams.get("type") ?? "", url.searchParams.get("place") ?? "");
});
