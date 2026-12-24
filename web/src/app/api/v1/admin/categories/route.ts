import { adminRoute } from "@/server/api";
import { addCategory, newCategoryInput } from "@/server/admin";

export const POST = adminRoute(async ({ user, req }) => addCategory(user.id, newCategoryInput.parse(await req.json())));
