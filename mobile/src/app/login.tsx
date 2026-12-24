import * as Apple from "expo-apple-authentication";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Platform, useColorScheme, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Btn, Card, Err, Field, FormScreen, Logo, T, Title } from "@/components/ui";
import { API, authClient, queryClient } from "@/lib/api";
import { useCatalog } from "@/lib/hooks";
import { useColors } from "@/lib/theme";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "البريد أو كلمة المرور غير صحيحة.",
  USER_ALREADY_EXISTS: "هذا البريد مسجل من قبل. جرّب الدخول بدل إنشاء حساب.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "هذا البريد مسجل من قبل. جرّب الدخول بدل إنشاء حساب.",
  INVALID_EMAIL: "البريد الإلكتروني غير صحيح.",
  EMAIL_NOT_VERIFIED: "لم تفعّل حسابك بعد. أرسلنا رابط التفعيل إلى بريدك.",
  BANNED_USER: "هذا الحساب موقوف. تواصل مع إدارة متاح للاستفسار.",
};
type Result = { data?: unknown; error?: { code?: string; status?: number } | null };

export default function LoginScreen() {
  const c = useColors();
  const dark = useColorScheme() === "dark";
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { data } = useCatalog();
  const providers = data?.providers ?? [];
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function attempt(work: () => Promise<Result>, mustVerify?: (r: Result) => boolean) {
    setBusy(true);
    setError("");
    try {
      const r = await work();
      if (r.error) setError(MESSAGES[r.error.code ?? ""] ?? (r.error.status === 429 ? "محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى." : "تعذر إتمام الدخول. حاول مرة أخرى."));
      else if (mustVerify?.(r)) setSent(true);
      else if ((await authClient.getSession()).data) {
        await queryClient.invalidateQueries();
        if (router.canGoBack()) router.back();
        else router.replace((next?.startsWith("/") ? next : "/") as Href);
      }
    } catch (e) {
      // إغلاق نافذة Apple أو Google ليس خطأ
      if ((e as { code?: string }).code !== "ERR_REQUEST_CANCELED") setError("تعذر الاتصال. تحقق من الإنترنت ثم حاول مرة أخرى.");
    }
    setBusy(false);
  }
  async function apple(): Promise<Result> {
    const r = await Apple.signInAsync({ requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL] });
    if (!r.identityToken) return { error: {} };
    return authClient.signIn.social({ provider: "apple", idToken: { token: r.identityToken, user: { name: { firstName: r.fullName?.givenName ?? undefined, lastName: r.fullName?.familyName ?? undefined } } } });
  }
  function submit() {
    const mail = email.trim().toLowerCase();
    if (signup && name.trim().length < 2) return setError("اكتب اسمك من حرفين على الأقل.");
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError(MESSAGES.INVALID_EMAIL);
    if (password.length < 8) return setError("كلمة المرور 8 أحرف على الأقل.");
    void attempt(() => (signup ? authClient.signUp.email({ name: name.trim().slice(0, 50), email: mail, password }) : authClient.signIn.email({ email: mail, password })), (r) => signup && !(r.data as { token?: string | null })?.token);
  }
  const open = (path: string) => void WebBrowser.openBrowserAsync(API + path);

  if (sent) return <FormScreen><Card><Title>تحقق من بريدك</Title><T>أرسلنا رابط التفعيل إلى {email.trim()}. افتحه ثم عد إلى هنا وادخل.</T><Btn label="ادخل الآن" onPress={() => { setSent(false); setSignup(false); }} /></Card></FormScreen>;
  return (
    <FormScreen>
      <View style={{ alignItems: "center", gap: 6, paddingVertical: 8 }}><Logo width={130} /><T color="muted" style={{ textAlign: "center" }}>حساب واحد للنشر والمراسلة والمفضلة، مجانًا.</T></View>
      {Platform.OS === "ios" && providers.includes("apple") && (
        <Apple.AppleAuthenticationButton buttonType={Apple.AppleAuthenticationButtonType.CONTINUE} buttonStyle={dark ? Apple.AppleAuthenticationButtonStyle.WHITE : Apple.AppleAuthenticationButtonStyle.BLACK} cornerRadius={14} style={{ height: 50 }} onPress={() => void attempt(apple)} />
      )}
      {(["google", "facebook"] as const).filter((p) => providers.includes(p)).map((p) => (
        <View key={p}>
          <Btn kind="line" disabled={busy} label={`المتابعة عبر ${p === "google" ? "Google" : "Facebook"}`} onPress={() => void attempt(() => authClient.signIn.social({ provider: p, callbackURL: "/" }))} />
          <View pointerEvents="none" style={{ position: "absolute", start: 16, top: 14 }}><ProviderMark name={p} /></View>
        </View>
      ))}
      <Card>
        <Title size={19}>{signup ? "حساب جديد بالبريد" : "الدخول بالبريد"}</Title>
        {signup && <Field label="الاسم" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={50} />}
        <Field label="البريد الإلكتروني" value={email} onChangeText={setEmail} autoComplete="email" textContentType="emailAddress" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Field label="كلمة المرور" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={signup ? "new-password" : "current-password"} textContentType={signup ? "newPassword" : "password"} hint={signup ? "8 أحرف على الأقل" : undefined} onSubmitEditing={submit} />
        <Err>{error}</Err>
        <Btn label={signup ? "إنشاء الحساب" : "دخول"} busy={busy} onPress={submit} />
        <Btn small kind="soft" label={signup ? "لدي حساب" : "إنشاء حساب جديد"} onPress={() => { setSignup(!signup); setError(""); }} />
        {!signup && <T bold color="brand" accessibilityRole="link" onPress={() => open("/login")} style={{ paddingVertical: 8 }}>نسيت كلمة المرور؟</T>}
      </Card>
      <T size={14} color="muted" style={{ textAlign: "center" }}>بالمتابعة فأنت توافق على <T size={14} bold color="brand" accessibilityRole="link" onPress={() => open("/terms")}>الشروط</T> و<T size={14} bold color="brand" accessibilityRole="link" onPress={() => open("/privacy")}>سياسة الخصوصية</T>.</T>
      <View style={{ height: 1, backgroundColor: c.bg }} />
    </FormScreen>
  );
}

function ProviderMark({ name }: { name: "google" | "facebook" }) {
  if (name === "facebook") return <Svg width={22} height={22} viewBox="0 0 24 24"><Path fill="#1877F2" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.79-4.67 4.53-4.67 1.31 0 2.68.24 2.68.24v2.95h-1.5c-1.5 0-1.96.92-1.96 1.87V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z" /></Svg>;
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81Z" /><Path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z" /><Path fill="#FBBC05" d="M5.28 14.28a7.2 7.2 0 0 1 0-4.56v-3.1h-4a12 12 0 0 0 0 10.76l4-3.1Z" /><Path fill="#EA4335" d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z" />
    </Svg>
  );
}
