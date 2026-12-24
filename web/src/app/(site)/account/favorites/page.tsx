import { ListingCard } from "@/components/listing-card";
import { Empty } from "@/components/ui";
import { favoriteListings } from "@/server/listings";
import { requireUser } from "@/server/session";

export default async function FavoritesPage() {
  const items = await favoriteListings((await requireUser("/account/favorites")).id);
  return (
    <>
      <h1 className="mb-4 text-2xl">المفضلة</h1>
      {items.length
        ? <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">{items.map((l) => <ListingCard key={l.id} listing={l} />)}</div>
        : <Empty title="مفضلتك فارغة" text="اضغط القلب على أي إعلان ليُحفظ هنا، وسننبّهك إذا انخفض سعره." href="/search" action="تصفّح الإعلانات" />}
    </>
  );
}
