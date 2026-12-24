import { userRoute } from "@/server/api";
import { favoriteListings } from "@/server/listings";

export const GET = userRoute(async ({ user }) => ({ items: await favoriteListings(user.id) }));
