import { userRoute } from "@/server/api";
import { addReview, reviewInput } from "@/server/users";

export const POST = userRoute<{ id: string }>(async ({ user, params, req }) => addReview(user.id, params.id, reviewInput.parse(await req.json())));
