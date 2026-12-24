type Params = Record<string, string | string[] | undefined>;

/** معاملات الرابط نصوصًا مفردة وبلا قيم فارغة */
export function flat(p: Params): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) {
    const s = (Array.isArray(v) ? v[0] : v)?.trim();
    if (s) out[k] = s;
  }
  return out;
}
export function searchHref(p: Params, path = "/search"): string {
  const q = new URLSearchParams(flat(p)).toString();
  return q ? `${path}?${q}` : path;
}
/** لا يُسمح بالتحويل بعد الدخول إلى خارج الموقع */
export const safeNext = (v: string | undefined) => (v && /^\/(?![/\\])/.test(v) ? v : "/");
