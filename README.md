<div dir="rtl">

# متاح

سوق الإعلانات المبوبة المجاني لكل سوريا: عقارات وسيارات وموبايلات وأجهزة كهربائية وأدوات وكل ما يتبادله الناس. البائع والمشتري يتفقان مباشرة، ومن دون عمولة.

| المجلد | المحتوى |
| --- | --- |
| `web/` | الموقع ولوحة الإدارة (`/admin`) والخادم (`/api/v1`): Next.js وPostgreSQL |
| `mobile/` | تطبيق أندرويد وآيفون بكود واحد: Expo وReact Native |
| `shared/` | الأقسام والأنواع وتنسيق الأسعار والتواريخ، يستخدمها الاثنان |
| `data/` | محافظات سوريا ومدنها وأحياؤها وقراها، مع مصادرها |
| `brand/` | الشعار والألوان. بعد أي تعديل شغّل `python3 brand-sync.py` |
| `deploy/` | ملفات تشغيل الخادم عبر Docker |

## التشغيل على جهازك

يلزم Node 22 وPostgreSQL 16 أو أحدث، وقاعدة باسم `mtaah` ومستخدمها `mtaah` وكلمته `mtaah` (أو اضبط `DATABASE_URL`).

<div dir="ltr">

```bash
cd web && npm install
npm run db:setup    # الجداول والأقسام والمناطق
npm run db:demo     # إعلانات للتجربة (اختياري)
npm run dev         # http://localhost:3000

cd ../mobile && npm install
npx expo start      # EXPO_PUBLIC_API_URL يحدد عنوان الخادم
```

</div>

## الاختبارات

<div dir="ltr">

```bash
cd web
npm run typecheck && npm run lint && npm test
npm run build && npm run e2e    # رحلة البائع والمشتري والمدير، وفحص الوصول
```

</div>

تعمل كلها تلقائيًا على GitHub مع كل تعديل.

## الوثائق

- [النشر والمفاتيح والمتاجر](docs/deployment.md)
- [المشروع القديم: السلبيات](docs/weaknesses.md) و[واجهته](docs/legacy-api.md) و[بياناته](docs/data-model.md)

لا تُرفع إلى هذا المستودع كلمات مرور أو مفاتيح أو بيانات مستخدمين.

</div>
