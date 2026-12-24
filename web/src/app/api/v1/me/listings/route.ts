import { userRoute } from "@/server/api";
import { myListings } from "@/server/listings";

export const GET = userRoute(async ({ user }) => ({ items: await myListings(user.id) }));
