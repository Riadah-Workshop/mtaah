import { adminRoute } from "@/server/api";
import { moderateInput, moderateListing } from "@/server/admin";

export const POST = adminRoute<{ id: string }>(async ({ user, params, req }) => moderateListing(user.id, Number(params.id), moderateInput.parse(await req.json())));
