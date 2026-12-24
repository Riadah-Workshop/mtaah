import { userRoute } from "@/server/api";
import { revealPhone } from "@/server/listings";

export const POST = userRoute<{ id: string }>(({ user, params }) => revealPhone(Number(params.id), user.id));
