import { userRoute } from "@/server/api";
import { listSavedSearches, savedSearchInput, saveSearch } from "@/server/users";

export const GET = userRoute(async ({ user }) => ({ items: await listSavedSearches(user.id) }));
export const POST = userRoute(async ({ user, req }) => saveSearch(user.id, savedSearchInput.parse(await req.json())));
