import { adminRoute } from "@/server/api";
import { broadcast, broadcastInput } from "@/server/admin";

export const POST = adminRoute(async ({ user, req }) => broadcast(user.id, broadcastInput.parse(await req.json())));
