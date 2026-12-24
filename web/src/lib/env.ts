const get = (key: string, fallback = "") => process.env[key]?.trim() || fallback;

const required = (key: string, devFallback: string) => {
  const value = get(key);
  if (value) return value;
  // أثناء البناء لا تتوفر الأسرار، لكن التشغيل في الإنتاج بدونها خطأ يجب أن يظهر فورًا.
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(`المتغير ${key} مطلوب في الإنتاج`);
  }
  return devFallback;
};

export const env = {
  get DATABASE_URL() { return required("DATABASE_URL", "postgres://mtaah:mtaah@localhost:5432/mtaah"); },
  get AUTH_SECRET() { return required("AUTH_SECRET", "dev-only-secret-not-for-production-use"); },
  get APP_URL() { return required("APP_URL", "http://localhost:3000").replace(/\/$/, ""); },
  get SUPPORT_EMAIL() { return get("SUPPORT_EMAIL"); },
  google: { id: get("GOOGLE_CLIENT_ID"), secret: get("GOOGLE_CLIENT_SECRET") },
  facebook: { id: get("FACEBOOK_CLIENT_ID"), secret: get("FACEBOOK_CLIENT_SECRET") },
  apple: { id: get("APPLE_CLIENT_ID"), secret: get("APPLE_CLIENT_SECRET"), bundleId: get("APPLE_BUNDLE_ID", "com.mtaah.app"), teamId: get("APPLE_TEAM_ID") },
  androidCerts: get("ANDROID_CERT_SHA256").split(",").map((x) => x.trim()).filter(Boolean),
  smtp: { url: get("SMTP_URL"), from: get("SMTP_FROM", "متاح <no-reply@localhost>") },
  s3: { endpoint: get("S3_ENDPOINT").replace(/\/$/, ""), bucket: get("S3_BUCKET"), key: get("S3_ACCESS_KEY_ID"), secret: get("S3_SECRET_ACCESS_KEY"), region: get("S3_REGION", "auto"), publicUrl: get("S3_PUBLIC_URL").replace(/\/$/, "") },
  uploadDir: get("UPLOAD_DIR", ".uploads"),
};

/** أزرار الدخول التي تظهر هي فقط ما ضُبطت مفاتيحه */
export const enabledProviders = () =>
  (["google", "facebook", "apple"] as const).filter((p) => env[p].id && env[p].secret);
