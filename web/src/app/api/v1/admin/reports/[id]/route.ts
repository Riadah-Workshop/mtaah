import { adminRoute } from "@/server/api";
import { z } from "zod";
import { dismissReport } from "@/server/admin";

export const DELETE = adminRoute<{ id: string }>(({ user, params }) => dismissReport(user.id, z.uuid().parse(params.id)));
