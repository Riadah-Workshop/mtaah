import { userRoute } from "@/server/api";
import { listConversations } from "@/server/chat";

export const GET = userRoute(async ({ user }) => ({ items: await listConversations(user.id) }));
