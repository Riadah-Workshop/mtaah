import { publicRoute } from "@/server/api";
import { searchListings } from "@/server/listings";
import { parseSearch } from "@/server/search";
import { canReview, getSeller, listReviews } from "@/server/users";

export const GET = publicRoute<{ id: string }>(async ({ user, params }) => {
  const seller = await getSeller(params.id);
  const [listings, reviews, reviewable] = await Promise.all([
    searchListings(parseSearch({ seller: params.id }), user?.id ?? null), listReviews(params.id), user ? canReview(user.id, params.id) : false,
  ]);
  return { seller, listings, reviews, canReview: reviewable };
});
