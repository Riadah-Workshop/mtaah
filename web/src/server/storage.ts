import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import { env } from "@/lib/env";

const KEY = /^[0-9a-f-]{36}(-t)?\.webp$/;
const hasS3 = () => Boolean(env.s3.endpoint && env.s3.bucket);
const s3 = () => new AwsClient({ accessKeyId: env.s3.key, secretAccessKey: env.s3.secret, region: env.s3.region, service: "s3" });
const s3Url = (key: string) => `${env.s3.endpoint}/${env.s3.bucket}/${key}`;
const localPath = (key: string) => path.join(path.resolve(/* turbopackIgnore: true */ env.uploadDir), key);

export const publicUrl = (key: string) => (hasS3() && env.s3.publicUrl ? `${env.s3.publicUrl}/${key}` : `/media/${key}`);

export async function putObject(key: string, body: Buffer) {
  if (!hasS3()) {
    await mkdir(path.dirname(localPath(key)), { recursive: true });
    return writeFile(localPath(key), body);
  }
  const res = await s3().fetch(s3Url(key), { method: "PUT", body: new Uint8Array(body), headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  if (!res.ok) throw new Error(`فشل حفظ الصورة: ${res.status}`);
}

export async function getObject(key: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!KEY.test(key)) return null;
  if (!hasS3()) return readFile(localPath(key)).then((b) => new Uint8Array(b)).catch(() => null);
  const res = await s3().fetch(s3Url(key));
  return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
}

export async function deleteObject(key: string) {
  if (!hasS3()) return rm(localPath(key), { force: true });
  const res = await s3().fetch(s3Url(key), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`فشل حذف الصورة: ${res.status}`);
}
