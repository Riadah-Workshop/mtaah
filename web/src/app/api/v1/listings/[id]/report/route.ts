import { userRoute } from "@/server/api";
import { reportInput, reportListing } from "@/server/listings";

export const POST = userRoute<{ id: string }>(async ({ user, params, req }) => reportListing(Number(params.id), user.id, reportInput.parse(await req.json())));
