import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
/** يثبت لأندرويد أن التطبيق يملك روابط الموقع، فتُفتح فيه مباشرة */
export const GET = () => Response.json(env.androidCerts.length ? [{
  relation: ["delegate_permission/common.handle_all_urls"],
  target: { namespace: "android_app", package_name: env.apple.bundleId, sha256_cert_fingerprints: env.androidCerts },
}] : []);
