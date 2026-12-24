import { userRoute } from "@/server/api";
import { z } from "zod";
import { deleteSavedSearch } from "@/server/users";

export const DELETE = userRoute<{ id: string }>(async ({ user, params }) => { await deleteSavedSearch(z.uuid().parse(params.id), user.id); });
