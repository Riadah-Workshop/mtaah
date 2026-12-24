import { userRoute } from "@/server/api";
import { setFavorite } from "@/server/listings";

export const PUT = userRoute<{ id: string }>(({ user, params }) => setFavorite(Number(params.id), user.id, true));
export const DELETE = userRoute<{ id: string }>(({ user, params }) => setFavorite(Number(params.id), user.id, false));
