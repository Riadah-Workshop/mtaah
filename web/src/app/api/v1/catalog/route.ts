import { publicRoute } from "@/server/api";
import { getCategories } from "@/server/catalog";
import { enabledProviders } from "@/lib/env";

export const GET = publicRoute(async () => ({ categories: await getCategories(), providers: enabledProviders() }));
