import { publicRoute, viewerKey } from "@/server/api";
import { recordView } from "@/server/listings";

export const POST = publicRoute<{ id: string }>(({ user, params, req }) => recordView(Number(params.id), viewerKey(user, req.headers)));
