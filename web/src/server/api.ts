import { createHash } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { ApiError, forbidden, unauthorized } from "./errors";
import { rateLimit } from "./rate-limit";
import { userFromHeaders, type SessionUser } from "./session";

type Ctx<P, U> = { req: Request; params: P; user: U; url: URL; ip: string };
type RouteArgs<P> = { params: Promise<P> };
type Handler<P, U> = (ctx: Ctx<P, U>) => Promise<unknown>;

/** يُرفض الطلب الضخم قبل قراءته في الذاكرة. أكبر طلب مسموح صورة من 15 ميغابايت. */
const MAX_BODY = 16 * 1024 * 1024;

/** آخر عنوان أضافه الخادم الوسيط؛ ما قبله قد يكتبه الزائر بنفسه. */
export const clientIp = (h: Headers) => h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";

export const viewerKey = (user: SessionUser | null, h: Headers) =>
  user ? `u:${user.id}` : `a:${createHash("sha256").update(`${env.AUTH_SECRET}|${clientIp(h)}|${h.get("user-agent") ?? ""}`).digest("hex").slice(0, 32)}`;

function wrap<P, U>(resolve: (user: SessionUser | null) => U, handler: Handler<P, U>) {
  return async (req: Request, args: RouteArgs<P>): Promise<Response> => {
    try {
      const mutating = req.method !== "GET";
      const origin = req.headers.get("origin");
      if (mutating && origin && origin !== env.APP_URL && !origin.startsWith("mtaah://")) throw forbidden("مصدر الطلب غير موثوق");
      if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) throw new ApiError(413, "too_large", "حجم الملف أكبر من المسموح");
      const ip = clientIp(req.headers);
      const sessionUser = await userFromHeaders(req.headers);
      const user = resolve(sessionUser);
      if (mutating) await rateLimit(`write:${sessionUser?.id ?? ip}`, 120, 60);
      const result = await handler({ req, params: await args.params, user, url: new URL(req.url), ip });
      return Response.json(result ?? { ok: true }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

function errorResponse(e: unknown): Response {
  if (e instanceof z.ZodError) {
    const issue = e.issues[0];
    return Response.json({ error: { code: "invalid", message: issue.message, field: issue.path.join(".") } }, { status: 400 });
  }
  if (e instanceof ApiError) return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  if (e instanceof SyntaxError) return Response.json({ error: { code: "invalid", message: "صيغة الطلب غير صحيحة" } }, { status: 400 });
  console.error(e);
  return Response.json({ error: { code: "internal", message: "حدث خطأ غير متوقع لدينا. حاول مرة أخرى بعد قليل." } }, { status: 500 });
}

export const publicRoute = <P = object>(h: Handler<P, SessionUser | null>) => wrap<P, SessionUser | null>((u) => u, h);
export const userRoute = <P = object>(h: Handler<P, SessionUser>) =>
  wrap<P, SessionUser>((u) => { if (!u) throw unauthorized(); return u; }, h);
export const adminRoute = <P = object>(h: Handler<P, SessionUser>) =>
  wrap<P, SessionUser>((u) => { if (!u) throw unauthorized(); if (u.role !== "admin") throw forbidden(); return u; }, h);
