<p align="center">
  <img src="public/brand/haris-horizontal.png" alt="حارس · Haris" height="110" />
</p>

<h3 align="center">منصة عربية لفحص أمان المواقع، بتقرير مفهوم لصاحب الموقع</h3>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-123D3A?style=flat-square" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-16877D?style=flat-square" />
  <img alt="Tests" src="https://img.shields.io/badge/tests-43%20passing-22C55E?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-3B82F6?style=flat-square" />
</p>

---

صاحب متجر أو شركة صغيرة عنده موقع، ومش عارف إذا كانت شهادة الأمان شغالة صح، ولا الهيدرز ناقصة، ولا فيه نسخة قديمة مكشوفة. الأدوات العالمية بتطلع تقارير إنجليزي بمئات السطور.

حارس بيعمل العكس: المستخدم بيضيف موقعه، بيثبت ملكيته، والمحرك بيفحص اللي أي حد شايفه من بره، وبيرجع **درجة من ١٠٠** و**شرح عربي لكل نقطة** و**خطوات إصلاح** والدليل اللي اتقاس.

> فحص سطحي، مش اختبار اختراق. ومفيش فحص لأي موقع قبل ما صاحبه يثبت ملكيته.

## لقطات

**الصفحة الرئيسية (ديسكتوب)**

<img src="docs/screenshots/home-desktop.png" alt="الصفحة الرئيسية" width="900" />

| لوحة التحكم | التقرير |
| --- | --- |
| <img src="docs/screenshots/dashboard.png" alt="لوحة التحكم" width="440" /> | <img src="docs/screenshots/report.png" alt="التقرير" width="440" /> |

| إضافة موقع وإثبات الملكية | الموبايل: الرئيسية والتقرير |
| --- | --- |
| <img src="docs/screenshots/add-site.png" alt="إضافة موقع" width="440" /> | <img src="docs/screenshots/home-mobile.png" alt="الرئيسية على الموبايل" width="200" /> <img src="docs/screenshots/report-mobile.png" alt="التقرير على الموبايل" width="200" /> |

## الميزات الحالية

- **خمس فئات فحص، ١٠٠ نقطة:** الشهادة والتشفير (٢٥)، هيدرز الأمان (٣٠)، الكوكيز (٢٠)، الإصدارات المكشوفة (١٥)، البريد والـDNS (١٠)، بالإضافة لفحص تحويل https.
- **سقوف ذكية:** شهادة غير صالحة تسقّف الدرجة على ٣٩، TLS قديم على ٤٩، كوكي بدون Secure على ٥٩، ومفيش تحويل https على ٧٤.
- **شرح عربي جاهز لكل كود ثغرة:** ليه مهمة، وخطوات إصلاح عملية، والدليل المقاس (بدون أي ادعاء CVE).
- **واجهة عربية RTL موبايل أولاً:** الصفحة الرئيسية، لوحة التحكم، إضافة موقع بثلاث طرق إثبات، صفحة الموقع، والتقرير.
- **حمايات في الكود مش في الكلام:** رفض الفحص قبل إثبات الملكية، منع SSRF وDNS rebinding، رفض المنصات المشتركة، وحدود طلبات صارمة.

## المعمارية

```
app/                 الصفحات (App Router) + server action للفحص
components/          الواجهة: ScoreRing، FindingsList، Shell، الأيقونات
lib/scanner/         المحرك: rules، guard، tls، headers، cookies، dns، versions، score، scan
lib/store.ts         تخزين مؤقت في الذاكرة (بيتبدل بـPostgres)
db/schema.sql        مخطط Postgres الكامل
tests/               43 اختبار (node:test)
scripts/scan.mts     تشغيل فحص من التيرمنال
```

`lib/scanner/rules.ts` هو مصدر الحقيقة الوحيد: كود الثغرة، شدتها، نقاطها، شرحها، وخطوات إصلاحها.

## تشغيل

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # المحرك + الداتا
npm run typecheck
npm run scan -- example.com --json
```

## الاختبارات

- **٣٥ اختبار للمحرك:** حساب الدرجة والسقوف، تطبيع النطاق، العناوين الداخلية، تقييم الهيدرز والكوكيز، SPF وDMARC، وكشف الإصدارات.
- **٨ اختبارات لقاعدة البيانات** على PGlite (Postgres مدمج بالـWASM): تطبيق المخطط، القيود، فحص واحد نشط لكل موقع، استعلام الطابور، وعدّاد الحصص.

## الحالة

| الجزء | الحالة |
| --- | --- |
| الهوية والواجهة | جاهزة |
| محرك الفحص | جاهز ومتحقق على مواقع حقيقية |
| مخطط قاعدة البيانات | جاهز ومتحقق على PGlite |
| المصادقة والـAPI | الجاي |
| قاعدة البيانات في التشغيل | الجاي (Neon، الـconnection string من env) |
| النشر والدفع | بره النطاق حاليًا |

## الهوية

البورد الكامل: [`docs/brand/haris-identity.png`](docs/brand/haris-identity.png)

| | |
| --- | --- |
| Forest Teal | `#123D3A` |
| Trust Teal | `#16877D` |
| Mint | `#DDF1E9` |
| Ivory | `#F7F6F1` |
| الحالات | `#22C55E` ممتاز · `#3B82F6` جيد · `#F59E0B` يحتاج انتباه · `#EF4444` خطر |
| الخطوط | Cairo للعربي · Inter للإنجليزي والأرقام |

## الترخيص

[MIT](LICENSE)
