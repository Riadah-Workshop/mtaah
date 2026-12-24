import { DeleteAccount, ProfileForm } from "@/components/account-forms";
import { requireUser } from "@/server/session";
import { me } from "@/server/users";

export default async function SettingsPage() {
  const mine = await me(await requireUser("/account/settings"));
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl">الإعدادات</h1>
      <ProfileForm name={mine.name} phone={mine.phone ?? ""} />
      <DeleteAccount />
    </div>
  );
}
