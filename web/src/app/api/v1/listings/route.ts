import { publicRoute, userRoute } from "@/server/api";
import { after } from "next/server";
import { countListings, createListing, searchListings } from "@/server/listings";
import { parseSearch } from "@/server/search";

export const GET = publicRoute(async ({ user, url }) => {
  const query = parseSearch(Object.fromEntries(url.searchParams));
  const cursor = url.searchParams.get("cursor");
  const [page, total] = await Promise.all([searchListings(query, user?.id ?? null, cursor), cursor ? null : countListings(query, user?.id ?? null)]);
  return { ...page, total };
});

export const POST = userRoute(async ({ user, req }) => {
  const { afterResponse, ...result } = await createListing(user.id, await req.json());
  after(afterResponse);
  return result;
});
