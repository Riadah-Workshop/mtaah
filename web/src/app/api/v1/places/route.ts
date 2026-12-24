import { publicRoute } from "@/server/api";
import { listPlaces, placeChain, searchPlaces } from "@/server/catalog";

export const GET = publicRoute(async ({ url }) => {
  const p = url.searchParams;
  if (p.has("chain")) return { items: await placeChain(p.get("chain")!) };
  if (p.has("search")) return { items: await searchPlaces(p.get("search")!) };
  return { items: await listPlaces(p.get("parent"), p.get("q") ?? "") };
});
