import { getObject } from "@/server/storage";

export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const body = await getObject((await params).key);
  if (!body) return new Response(null, { status: 404 });
  return new Response(body, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
}
