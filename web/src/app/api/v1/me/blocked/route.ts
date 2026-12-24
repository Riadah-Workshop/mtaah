import { userRoute } from "@/server/api";
import { blockedUsers } from "@/server/users";

export const GET = userRoute(async ({ user }) => ({ items: await blockedUsers(user.id) }));
