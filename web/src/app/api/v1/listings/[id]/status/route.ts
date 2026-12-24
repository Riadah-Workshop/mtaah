import { userRoute } from "@/server/api";
import { z } from "zod";
import { setListingStatus } from "@/server/listings";

const input = z.object({ status: z.enum(["active", "sold", "hidden"]) });
export const POST = userRoute<{ id: string }>(async ({ user, params, req }) => setListingStatus(Number(params.id), user.id, input.parse(await req.json()).status));
