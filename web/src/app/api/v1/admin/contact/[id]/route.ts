import { adminRoute } from "@/server/api";
import { z } from "zod";
import { resolveContact } from "@/server/admin";

export const DELETE = adminRoute<{ id: string }>(({ user, params }) => resolveContact(user.id, z.uuid().parse(params.id)));
