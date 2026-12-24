export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}
export const notFound = (what = "الصفحة غير موجودة") => new ApiError(404, "not_found", what);
export const forbidden = (why = "لا تملك صلاحية لهذا الإجراء") => new ApiError(403, "forbidden", why);
export const badRequest = (why: string) => new ApiError(400, "bad_request", why);
export const unauthorized = () => new ApiError(401, "unauthorized", "سجّل الدخول أولًا للمتابعة");
