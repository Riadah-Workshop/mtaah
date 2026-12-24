import { userRoute } from "@/server/api";
import { after } from "next/server";
import { getConversation, messageInput, pushMessage, sendMessage } from "@/server/chat";

export const GET = userRoute<{ id: string }>(({ user, params }) => getConversation(params.id, user.id));
export const POST = userRoute<{ id: string }>(async ({ user, params, req }) => {
  const { body } = messageInput.parse(await req.json());
  const sent = await sendMessage(params.id, user.id, body);
  after(() => pushMessage(sent, user.name, body));
});
