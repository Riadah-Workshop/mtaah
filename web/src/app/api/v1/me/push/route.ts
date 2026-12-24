import { userRoute } from "@/server/api";
import { z } from "zod";
import { deletePushToken, savePushToken } from "@/server/users";

const input = z.object({ token: z.string().regex(/^Expo(nent)?PushToken\[.{10,80}\]$/) });
export const POST = userRoute(async ({ user, req }) => savePushToken(user.id, input.parse(await req.json()).token));
export const DELETE = userRoute(async ({ user, req }) => { await deletePushToken(user.id, input.parse(await req.json()).token); });
