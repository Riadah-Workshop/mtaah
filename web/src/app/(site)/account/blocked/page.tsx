import { Avatar, Empty } from "@/components/ui";
import { BlockButton } from "@/components/user-actions";
import { requireUser } from "@/server/session";
import { blockedUsers } from "@/server/users";

export default async function BlockedPage() {
  const items = await blockedUsers((await requireUser("/account/blocked")).id);
  return (
    <>
      <h1 className="mb-4 text-2xl">المحظورون</h1>
      {!items.length && <Empty title="لم تحظر أحدًا" text="يمكنك حظر أي مستخدم من صفحته أو من المحادثة، فلا يستطيع مراسلتك." />}
      <ul className="space-y-2">{items.map((u) => <li key={u.id} className="card flex items-center gap-3 px-4 py-3"><Avatar name={u.name} image={u.image} /><strong className="min-w-0 flex-1 truncate">{u.name}</strong><BlockButton id={u.id} blocked /></li>)}</ul>
    </>
  );
}
