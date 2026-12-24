import { publicRoute } from "@/server/api";
import { trending } from "@/server/listings";

export const GET = publicRoute(async ({ user, url }) => ({
  items: await trending(user?.id ?? null, 50, { category: url.searchParams.get("category") ?? undefined, place: url.searchParams.get("place") ?? undefined }),
}));
