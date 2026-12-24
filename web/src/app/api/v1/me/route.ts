import { userRoute } from "@/server/api";
import { deleteAccount, me, profileInput, updateProfile } from "@/server/users";

export const GET = userRoute(({ user }) => me(user));
export const PATCH = userRoute(async ({ user, req }) => { await updateProfile(user.id, profileInput.parse(await req.json())); });
export const DELETE = userRoute(({ user }) => deleteAccount(user.id));
