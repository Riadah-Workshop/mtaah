import { publicRoute, userRoute } from "@/server/api";
import { after } from "next/server";
import { deleteListing, getListing, similarListings, updateListing } from "@/server/listings";

const id = (p: { id: string }) => Number(p.id);

export const GET = publicRoute<{ id: string }>(async ({ user, params }) => {
  const listing = await getListing(id(params), user);
  return { listing, similar: await similarListings(listing, user?.id ?? null) };
});

export const PUT = userRoute<{ id: string }>(async ({ user, params, req }) => {
  const { afterResponse, ...result } = await updateListing(id(params), user.id, await req.json());
  after(afterResponse);
  return result;
});

export const DELETE = userRoute<{ id: string }>(({ user, params }) => deleteListing(id(params), user));
