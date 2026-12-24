import { userRoute } from "@/server/api";
import { setBlocked } from "@/server/users";

export const PUT = userRoute<{ id: string }>(({ user, params }) => setBlocked(user.id, params.id, true));
export const DELETE = userRoute<{ id: string }>(({ user, params }) => setBlocked(user.id, params.id, false));
