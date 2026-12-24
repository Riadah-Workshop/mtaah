import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendEmail } from "./email";
import { enabledProviders, env } from "./env";

const isDev = process.env.NODE_ENV === "development";
const providers = enabledProviders();

export const auth = betterAuth({
  appName: "متاح",
  baseURL: env.APP_URL,
  secret: env.AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // التفعيل إلزامي متى كان البريد مضبوطًا؛ بدونه لا يمكن إيصال الرابط.
    requireEmailVerification: Boolean(env.smtp.url),
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) =>
      sendEmail(user.email, "إعادة ضبط كلمة المرور في متاح", "وصلنا طلب لإعادة ضبط كلمة المرور. إن لم تطلب ذلك فتجاهل هذه الرسالة.", { label: "اختيار كلمة مرور جديدة", url }),
  },
  emailVerification: {
    sendOnSignUp: Boolean(env.smtp.url),
    autoSignInAfterVerification: true,
    sendVerificationEmail: ({ user, url }) =>
      sendEmail(user.email, "فعّل حسابك في متاح", `أهلًا ${user.name}، اضغط الزر لتأكيد بريدك وبدء استخدام متاح.`, { label: "تفعيل الحساب", url }),
  },
  // يتحقق الخادم من رمز المزوّد نفسه؛ لا يُقبل بريد يرسله التطبيق.
  socialProviders: {
    ...(providers.includes("google") && { google: { clientId: env.google.id.split(","), clientSecret: env.google.secret } }),
    ...(providers.includes("facebook") && { facebook: { clientId: env.facebook.id, clientSecret: env.facebook.secret } }),
    ...(providers.includes("apple") && { apple: { clientId: env.apple.id, clientSecret: env.apple.secret, appBundleIdentifier: env.apple.bundleId } }),
  },
  account: { accountLinking: { enabled: true } },
  user: {
    additionalFields: { phone: { type: "string", required: false, input: false } },
    deleteUser: { enabled: true },
  },
  rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "database" },
  trustedOrigins: ["mtaah://", "https://appleid.apple.com", ...(isDev ? ["exp://", "http://localhost:8081"] : [])],
  plugins: [admin({ bannedUserMessage: "هذا الحساب موقوف. تواصل مع إدارة متاح للاستفسار." }), expo()],
});
