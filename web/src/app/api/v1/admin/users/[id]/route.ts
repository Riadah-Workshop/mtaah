import { adminRoute } from "@/server/api";
import { banInput, setBanned } from "@/server/admin";

export const POST = adminRoute<{ id: string }>(async ({ user, params, req }) => setBanned(user.id, params.id, banInput.parse(await req.json())));
