import { ConversationList } from "@/components/conversation-list";
import { listConversations } from "@/server/chat";
import { requireUser } from "@/server/session";

export const metadata = { title: "الرسائل", robots: { index: false } };

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/messages");
  return (
    <div className="wrap grid gap-4 pt-4 max-md:px-0 md:h-[calc(100dvh-4rem)] md:grid-cols-[21rem_1fr] md:py-6">
      <ConversationList initial={await listConversations(user.id)} />
      {children}
    </div>
  );
}
