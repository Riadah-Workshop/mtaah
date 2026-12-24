import { publicRoute } from "@/server/api";
import { home } from "@/server/listings";

export const GET = publicRoute(({ user }) => home(user?.id ?? null));
