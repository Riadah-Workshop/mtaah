import { adminRoute } from "@/server/api";
import { categoryInput, updateCategory } from "@/server/admin";

export const POST = adminRoute<{ id: string }>(async ({ user, params, req }) => updateCategory(user.id, params.id, categoryInput.parse(await req.json())));
