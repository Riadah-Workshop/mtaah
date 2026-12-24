import { userRoute } from "@/server/api";
import { listNotifications, markNotificationsRead } from "@/server/notify";

export const GET = userRoute(async ({ user }) => ({ items: await listNotifications(user.id) }));
export const POST = userRoute(async ({ user }) => { await markNotificationsRead(user.id); });
