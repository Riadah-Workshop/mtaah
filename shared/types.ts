import type { Condition, Currency, FieldDef, ListingStatus, PriceType } from "./catalog";

export type Category = { id: string; parentId: string | null; nameAr: string; icon: string | null; fields: FieldDef[]; noCondition: boolean };
export type LocationType = "governorate" | "city" | "neighborhood" | "village";
export type Place = { id: string; parentId: string | null; type: LocationType; nameAr: string; childCount: number };

export type Photo = { id: string; url: string; thumb: string; width: number; height: number };
export type ListingCard = {
  id: number; title: string; priceType: PriceType; price: number | null; currency: Currency;
  condition: Condition | null; status: ListingStatus; place: string; categoryId: string; categoryName: string;
  photo: Photo | null; photoCount: number; views: number; favorites: number; favorited: boolean; highlights: string[]; createdAt: string;
};
export type Seller = { id: string; name: string; image: string | null; joinedAt: string; activeListings: number; rating: number | null; ratingCount: number };
export type ListingDetail = ListingCard & {
  description: string; photos: Photo[]; attributes: { key: string; label: string; value: string }[]; rawAttributes: Record<string, string | number>;
  placeIds: string[]; hasPhone: boolean; /** لصاحب الإعلان فقط، ليعدّله */ phone: string | null; whatsapp: boolean; seller: Seller; isOwner: boolean;
};
export type Page<T> = { items: T[]; nextCursor: string | null };
export type ConversationItem = {
  id: string; listing: { id: number; title: string; thumb: string | null; status: ListingStatus };
  peer: { id: string; name: string; image: string | null }; lastMessage: string; lastAt: string; unread: number;
};
export type ChatMessage = { id: string; body: string; mine: boolean; createdAt: string; read: boolean };
export type ConversationDetail = Omit<ConversationItem, "lastMessage" | "lastAt" | "unread"> & { blocked: boolean; canReview: boolean; messages: ChatMessage[] };
export type NotificationItem = { id: string; type: string; title: string; body: string; link: string; read: boolean; createdAt: string };
export type Me = { id: string; name: string; email: string; image: string | null; phone: string | null; role: string; unreadMessages: number; unreadNotifications: number };
export type Home = { trending: ListingCard[]; latest: Page<ListingCard>; free: ListingCard[]; totals: { listings: number; governorates: number } };
export type Review = { id: string; author: string; rating: number; comment: string; createdAt: string };
/** سعر الوحدة (المتر أو الدونم) في الإعلانات المعروضة. null عندما لا تكفي الإعلانات. */
export type ValueEstimate = { currency: Currency; place: string; low: number; mid: number; high: number; listings: number };
export type MarketValue = { place: string; governorateId: string; unit: 1 | 1000; estimates: ValueEstimate[] };
