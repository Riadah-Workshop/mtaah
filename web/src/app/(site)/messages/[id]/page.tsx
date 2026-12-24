import { notFound } from "next/navigation";
import { Chat } from "@/components/chat";
import { getConversation } from "@/server/chat";
import { ApiError } from "@/server/errors";
import { requireUser } from "@/server/session";

export default async function ChatPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/messages/${id}`);
  const chat = await getConversation(id, user.id).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  return <Chat key={id} initial={chat} />;
}
