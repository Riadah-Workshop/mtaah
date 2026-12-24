import { notFound } from "next/navigation";
import { PostForm, type PostValues } from "@/components/post-form";
import { flat } from "@/lib/query";
import { getCategories, placeChain } from "@/server/catalog";
import { ApiError } from "@/server/errors";
import { getListing } from "@/server/listings";
import { requireUser } from "@/server/session";
import { me } from "@/server/users";

export const metadata = { title: "أضف إعلانك", robots: { index: false } };

export default async function PostPage({ searchParams }: PageProps<"/post">) {
  const { edit } = flat(await searchParams);
  const user = await requireUser(edit ? `/post?edit=${edit}` : "/post");
  const [categories, mine] = await Promise.all([getCategories(), me(user)]);
  if (!edit) return <div className="wrap max-w-2xl pt-6 md:pt-10"><PostForm categories={categories} profilePhone={mine.phone ?? ""} /></div>;

  const l = await getListing(Number(edit), user).catch((e) => { if (e instanceof ApiError) return null; throw e; });
  if (!l?.isOwner) notFound();
  const place = await placeChain(l.placeIds.at(-1)!);
  const values: PostValues = {
    title: l.title, description: l.description, categoryId: l.categoryId, place: { id: place.at(-1)!.id, name: place.at(-1)!.nameAr }, priceType: l.priceType, price: l.price ? String(l.price) : "", currency: l.currency,
    condition: l.condition ?? "", attributes: Object.fromEntries(Object.entries(l.rawAttributes).map(([k, v]) => [k, String(v)])), phone: l.phone ?? "", whatsapp: l.whatsapp, photos: l.photos,
  };
  return <div className="wrap max-w-2xl pt-6 md:pt-10"><PostForm categories={categories} editId={l.id} saved={values} profilePhone="" /></div>;
}
