<div dir="rtl">

# النشر

## 1. الموقع والخادم

يلزم خادم Linux فيه Docker (يكفي للبداية 2 معالج و4 غيغابايت ذاكرة)، ونطاق يشير سجلّا A له ولـ`www` إلى الخادم.

<div dir="ltr">

```bash
git clone <repo> && cd mtaah
cp web/.env.example web/.env      # املأ القيم
docker compose --env-file web/.env -f deploy/compose.yml up -d --build
```

</div>

شهادة HTTPS تصدر وتتجدد وحدها. للتحديث: `git pull` ثم الأمر الأخير نفسه.

**تعيين المدير:** أنشئ حسابك من الموقع أولًا، ثم:

<div dir="ltr">

```bash
docker compose --env-file web/.env -f deploy/compose.yml run --rm setup npm run db:admin -- you@example.com
```

</div>

**النسخ الاحتياطي:** تُحفظ يوميًا نسخة من القاعدة، وتبقى آخر سبع نسخ في وحدة `backups`. انسخها، ومعها وحدة `uploads`، إلى مكان خارج الخادم.

## 2. المفاتيح

كل القيم في `web/.env`. زر كل خدمة يظهر في الموقع والتطبيق بعد ملء مفتاحيها.

| الخدمة | من أين | عنوان الرجوع (Redirect URI) |
| --- | --- | --- |
| Google | console.cloud.google.com، نوع Web application | `https://النطاق/api/auth/callback/google` |
| Facebook | developers.facebook.com، منتج Facebook Login | `https://النطاق/api/auth/callback/facebook` |
| Apple | developer.apple.com، من Service ID ومفتاح Sign in with Apple | `https://النطاق/api/auth/callback/apple` |

- `APPLE_CLIENT_SECRET` رمز JWT يُولَّد من المفتاح ويُجدَّد قبل ستة أشهر.
- صفحة حذف البيانات التي يطلبها Facebook وGoogle Play: `/delete-account`، وسياسة الخصوصية: `/privacy`.
- **البريد:** `SMTP_URL` بصيغة `smtps://user:pass@host:465`. من دونه لا يعمل تأكيد البريد ولا استعادة كلمة المرور، فلا تفتح التسجيل للعموم قبله.

## 3. التطبيقان

يلزم حساب مجاني في expo.dev، وحساب Google Play Console، وحساب Apple Developer.

<div dir="ltr">

```bash
cd mobile
npx eas-cli@latest init
npx eas-cli@latest env:create     # EXPO_PUBLIC_API_URL=https://النطاق و EAS_PROJECT_ID
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform all
```

</div>

- **الإشعارات على أندرويد:** أنشئ مشروع Firebase وارفع `google-services.json` كمتغير ملف باسم `GOOGLE_SERVICES_JSON`، ومفتاح FCM V1 عبر `eas credentials`.
- **فتح روابط الموقع في التطبيق:** ضع `APPLE_TEAM_ID` و`ANDROID_CERT_SHA256` (من Play Console، قسم App signing) في `web/.env`.
- **نسخة تجربة سريعة:** من تبويب Actions في GitHub شغّل «نسخة أندرويد تجريبية».

</div>
