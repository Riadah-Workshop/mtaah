<div dir="rtl">

# النشر

## 1. الموقع والخادم على Hostinger وCoolify

هذه هي الطريقة المعتمدة. كلها من المتصفح، ولا تحتاج حاسوبًا.

**الخادم**

1. اشترِ من Hostinger خطة **KVM 2** (معالجان و8 غيغابايت ذاكرة و100 غيغابايت)، واختر القالب **Ubuntu 24.04 with Coolify**.
2. افتح لوحة Coolify فور انتهاء التجهيز، وأنشئ حساب المدير **مباشرة**: أول من يصل إلى صفحة التسجيل يملك الخادم. العنوان `http://IP:3000` بحسب دليل Hostinger، وإن لم يفتح فجرّب `http://IP:8000`. ثم اختر **Localhost**.

**النطاق `mtaah.sy`**

3. بعد تفعيل النطاق اطلب من الشركة التي سجّلته، أو أضف بنفسك في لوحة DNS لديها، السجلّين التاليين:

| النوع | الاسم | القيمة |
| --- | --- | --- |
| A | `@` | IP الخادم |
| A | `www` | IP الخادم |

لا تضف سجل AAAA. إن كانت الشركة لا تدير السجلات وتقبل خوادم أسماء (Nameservers) فقط، فاستعمل خدمة DNS خارجية وأعطِ الشركة خوادمها. وانتظر حتى يفتح `http://mtaah.sy` صفحة من الخادم قبل الخطوة 8، لأن شهادة HTTPS لا تصدر قبل ذلك.

شهادة HTTPS لنطاق ‎`.sy` تصدر من Let's Encrypt، وهي ما يستعمله Coolify تلقائيًا، وقد [أكد مستخدم ذلك في آب 2025](https://community.letsencrypt.org/t/le-certificates-for-sy-domains/240765). أما [ZeroSSL فلا تصدر شهادات لهذا النطاق](https://help.zerossl.com/hc/en-us/articles/360060119833)، فلا تخترها.

**ربط GitHub**

4. في Coolify: **Sources** ثم **New source** ثم **GitHub App**. اكتب في Organization: `Riadah-Workshop`، ثم **Continue** ثم **Register with GitHub** ثم **Create GitHub App**.
5. اضغط **Install repositories**، واختر **Only select repositories** ثم `mtaah` فقط.

**النشر**

6. افتح مشروعًا جديدًا، ثم **+ New** ثم **Private Repository (with GitHub App)**، واختر `mtaah` والفرع `main`.
7. اضبط القيم التالية:

| الحقل | القيمة |
| --- | --- |
| Build Pack | `Docker Compose` |
| Base Directory | `/` |
| Docker Compose Location | `/deploy/coolify.yml` |
| Domains لخدمة `web` | `https://mtaah.sy:3000,https://www.mtaah.sy:3000` |
| المتغير `APP_URL` | `https://mtaah.sy` من دون `:3000` ومن دون `/` في آخره |

الرقم 3000 يدل Coolify على المنفذ الداخلي فقط، ولا يظهر للزوار. اترك نطاقات بقية الخدمات فارغة. كلمة مرور القاعدة ومفتاح الجلسات يتولدان وحدهما.

8. اضغط **Deploy**. بعدها ينشر Coolify كل تعديل يصل إلى `main` تلقائيًا.

**تعيين المدير:** أنشئ حسابك من الموقع، ثم افتح **Terminal** في Coolify، واختر الحاوية `tools`، واكتب:

<div dir="ltr">

```bash
npm run db:admin -- you@example.com
```

</div>

**النسخ الاحتياطي:** تُحفظ يوميًا نسخة من القاعدة على الخادم نفسه، وتبقى آخر سبع نسخ. هذا لا يحمي من تلف الخادم، فتأكد من تفعيل نسخ Hostinger الأسبوعية للخادم كله.

### بديل: خادم Linux فيه Docker من دون Coolify

يكفي معالجان و4 غيغابايت ذاكرة، ونطاق يشير سجلّا A له ولـ`www` إلى الخادم.

<div dir="ltr">

```bash
git clone <repo> && cd mtaah
cp web/.env.example web/.env      # املأ القيم
docker compose --env-file web/.env -f deploy/compose.yml up -d --build
docker compose --env-file web/.env -f deploy/compose.yml run --rm setup npm run db:admin -- you@example.com
```

</div>

## 2. المفاتيح

تُكتب في صفحة **Environment Variables** في Coolify (أو في `web/.env` من دونه)، ثم يُعاد النشر. زر كل خدمة يظهر في الموقع والتطبيق بعد ملء مفتاحيها.

| الخدمة | من أين | عنوان الرجوع (Redirect URI) |
| --- | --- | --- |
| Google | console.cloud.google.com، نوع Web application | `https://mtaah.sy/api/auth/callback/google` |
| Facebook | developers.facebook.com، منتج Facebook Login | `https://mtaah.sy/api/auth/callback/facebook` |
| Apple | developer.apple.com، من Service ID ومفتاح Sign in with Apple | `https://mtaah.sy/api/auth/callback/apple` |

- `APPLE_CLIENT_SECRET` رمز JWT يُولَّد من المفتاح ويُجدَّد قبل ستة أشهر.
- صفحة حذف البيانات التي يطلبها Facebook وGoogle Play: `/delete-account`، وسياسة الخصوصية: `/privacy`.
- **البريد:** `SMTP_URL` بصيغة `smtps://user:pass@host:465`، و`SMTP_FROM` عنوان المرسل، مثل `متاح <no-reply@mtaah.sy>`، بعد إضافة سجلات SPF وDKIM التي يعطيها مزود البريد إلى النطاق. من دونه لا يعمل تأكيد البريد ولا استعادة كلمة المرور، فلا تفتح التسجيل للعموم قبله.

## 3. التطبيقان

يلزم حساب مجاني في expo.dev، وحساب Google Play Console، وحساب Apple Developer.

<div dir="ltr">

```bash
cd mobile
npx eas-cli@latest init
npx eas-cli@latest env:create     # EXPO_PUBLIC_API_URL=https://mtaah.sy و EAS_PROJECT_ID
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform all
```

</div>

- **الإشعارات على أندرويد:** أنشئ مشروع Firebase وارفع `google-services.json` كمتغير ملف باسم `GOOGLE_SERVICES_JSON`، ومفتاح FCM V1 عبر `eas credentials`.
- **فتح روابط الموقع في التطبيق:** اكتب `APPLE_TEAM_ID` و`ANDROID_CERT_SHA256` (من Play Console، قسم App signing) مع بقية المفاتيح.
- **نسخة تجربة سريعة:** من تبويب Actions في GitHub شغّل «نسخة أندرويد تجريبية».

</div>
