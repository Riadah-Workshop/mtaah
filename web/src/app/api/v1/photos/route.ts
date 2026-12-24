import { userRoute } from "@/server/api";
import { badRequest } from "@/server/errors";
import { uploadPhoto } from "@/server/photos";
import { rateLimit } from "@/server/rate-limit";

export const POST = userRoute(async ({ user, req }) => {
  await rateLimit(`photo:${user.id}`, 150, 3600);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw badRequest("اختر صورة أولًا");
  return uploadPhoto(user.id, file);
});
