import { userRoute } from "@/server/api";
import { after } from "next/server";
import { messageInput, pushMessage, startConversation } from "@/server/chat";

export const POST = userRoute<{ id: string }>(async ({ user, params, req }) => {
  const { body } = messageInput.parse(await req.json());
  const { id, sent } = await startConversation(Number(params.id), user.id, body);
  after(() => pushMessage(sent, user.name, body));
  return { id };
});
