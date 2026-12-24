import { NeedLogin } from "@/components/need-login";
import { PostForm } from "@/components/post-form";
import { Pending } from "@/components/ui";
import { useMe } from "@/lib/hooks";

export default function PostScreen() {
  const { signedIn, loading } = useMe();
  if (loading) return <Pending />;
  return signedIn ? <PostForm /> : <NeedLogin text="سجّل الدخول لتنشر إعلانك مجانًا ويصلك المشترون." />;
}
