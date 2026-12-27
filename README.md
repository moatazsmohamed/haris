<p align="center">
  <img src="public/brand/haris-horizontal.png" alt="حارس · Haris" height="110" />
</p>

<h3 align="center">منصة عربية لفحص أمان المواقع، بتقرير مفهوم لصاحب الموقع</h3>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-123D3A?style=flat-square" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-16877D?style=flat-square" />
  <a href="https://github.com/moatazsmohamed/haris/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/moatazsmohamed/haris/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="License" src="https://img.shields.io/badge/license-MIT-3B82F6?style=flat-square" />
</p>


> **افهم الإعدادات الظاهرة لموقعك، وبعدها تعرف تبدأ الإصلاح منين.**

`Next.js 15 · TypeScript · React · PostgreSQL · PGlite`

- إثبات ملكية النطاق أولًا، ثم تقرير عربي بنقاط وأدلة وخطوات إصلاح.
- واجهة RTL لرحلة إضافة الموقع، التحقق، التقارير والباقات.
- بوابة CI تشمل lint وtypecheck والاختبارات وبناء الإنتاج وsmoke محلي.

**الهوية:** Forest Teal `#123D3A` · Trust Teal `#16877D` · Ivory `#F7F6F1`

**النطاق:** تطبيق فحص سطحي؛ ليس اختبار اختراق ولا شهادة أمان. التحقق من حالة النشر خارج هذه المراجعة.

[الهوية البصرية](docs/brand/haris-identity.png) · [التشغيل والجودة](docs/OPERATIONS.md)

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
- **إثبات ملكية حقيقي:** توكن عشوائي من السيرفر بيترجع مرة واحدة، والداتابيز بتخزن الـhash بس. التحقق بثلاث طرق: سجل TXT، ملف على `/.well-known/`، أو وسم meta — بحد ١٠ محاولات في الساعة.
- **حسابات وجلسات:** تسجيل/دخول/خروج بكوكي HttpOnly، وكلمات السر بـscrypt، مع حدود معدل على الدخول والتسجيل.
- **إيميل التحقق واستعادة كلمة السر:** توكنات عشوائية بتتخزن كـhash، صفحات `/verify-email` و`/forgot-password` و`/reset-password`، وإعادة إرسال من الداشبورد. الإرسال بـResend لو المفتاح موجود، وإلا الرسالة بتظهر في لوج السيرفر (تطوير).
- **فحص مجدول:** مسار `/api/v1/cron/scan` محمي بـ`CRON_SECRET` بيفحص المواقع اللي ميعادها جه، ويسجّل تنبيهات لو الدرجة نزلت أو فيه ثغرة حرجة جديدة.
- **باقات وحصص:** حدود المواقع والفحوصات الشهرية حسب الباقة، صفحة `/billing`، وwebhook لـPaymob بيتحقق من التوقيع وبيفعّل الاشتراك.
- **لوحة إدارة:** إحصائيات، قائمة منع النطاقات (بتأثر على الفحص والتكوين)، آخر الفحوصات، والمستخدمين.
- **مفاتيح API:** إنشاء وإلغاء من `/settings`، المفتاح الكامل بيظهر مرة واحدة، والداتابيز فيها الـhash بس. المفتاح بيشتغل زي الجلسة في `Authorization: Bearer`.
- **CI على GitHub Actions:** lint + typecheck + tests + build + local smoke على كل PR.
- **حمايات في الكود مش في الكلام:** رفض الفحص قبل إثبات الملكية، منع SSRF وDNS rebinding، رفض المنصات المشتركة، فحص أصل الطلبات (CSRF)، سياسة CSP، وحدود طلبات صارمة.

## المعمارية

```
app/                 الصفحات (App Router) + مسارات API + server actions
components/          الواجهة: ScoreRing، FindingsList، Shell، AddSiteFlow، الأيقونات
lib/scanner/         المحرك: rules، guard، tls، headers، cookies، dns، versions، score، scan
lib/repo.ts          المستودع: واجهة واحدة + تنفيذين (ذاكرة / Postgres)
lib/verify.ts        إثبات الملكية: TXT / ملف / meta، بمقارنة hash وبحمايات SSRF
lib/session.ts       جلسة السيرفر كومبوننتس + صلاحية الأدمن
lib/rate-limit.ts    حدود المعدل (لكل process)
lib/mailer.ts        إرسال الإيميل (Resend أو لوج في التطوير)
lib/plans.ts         الباقات وحدودها
lib/paymob.ts        توقيع Paymob والتحقق منه
lib/notifications.ts مقارنة الفحوصات وطلوع التنبيهات
db/schema.sql        مخطط Postgres الكامل
tests/               اختبارات الوحدة والتكامل (node:test)
scripts/scan.mts     تشغيل فحص من التيرمنال
scripts/smoke.mjs    اختبار HTTP محلي للنسخة المبنية وقياس زمن الطلب
.github/workflows/   CI: lint + typecheck + tests + build + smoke
```

`lib/scanner/rules.ts` هو مصدر الحقيقة الوحيد: كود الثغرة، شدتها، نقاطها، شرحها، وخطوات إصلاحها.

## تشغيل

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # المحرك + الداتا
npm run typecheck
npm run lint
npm run build && npm run test:smoke
```

## الاختبارات

- **اختبارات المحرك:** حساب الدرجة والسقوف، تطبيع النطاق، العناوين الداخلية، تقييم الهيدرز والكوكيز، SPF وDMARC، وكشف الإصدارات.
- **اختبارات قاعدة البيانات على PGlite** (Postgres مدمج بالـWASM): تطبيق المخطط، القيود، فحص واحد نشط لكل موقع، استعلام الطابور، عدّاد الحصص، ودورة كاملة للفحص (تخزين + قراءة بنفس شكل المحرك).
- **اختبارات المصادقة والـAPI:** كلمات السر، الجلسات، التوكنات، مسارات الدخول والخروج والمواقع، وعدم تسريب التوكنات.
- **اختبارات التحقق والحدود:** مطابقة التوكن بالـhash، استخراج وسم meta، ونافذة حدود المعدل المنزلقة.

اختبار النسخة المبنية بيشتغل على loopback بس، ببيانات مؤقتة ومن غير أي فحص مواقع أو إرسال إيميل. بيقيس p50 وp95 للطلبات المحلية. راجع [دليل التشغيل والقياس](docs/OPERATIONS.md).

حدود المعدل دلوقتي في الذاكرة لكل process؛ في الإنتاج متعدد النسخ محتاجة Redis أو جدول في الداتابيز.

## تجربة المستخدم وقياس التفعيل

لوحة الإدارة بتعرض أعداد مجمعة من السجلات الفعلية الموجودة للحسابات الجديدة في آخر ٣٠ يوم (إضافة موقع، إثبات الملكية، تقرير محفوظ)، من غير إضافة أدوات تتبع أو كوكيز تحليلية. راجع [طريقة القياس وخطة أول مستخدمين](docs/EARLY_ADOPTION.md) وحدود الأرقام.

## سجل التقارير والمقارنة

من صفحة الموقع أو التقرير، تقدر تفتح أي تقرير محفوظ من آخر ٢٤ تقرير بدون إعادة فحص، وتقارنه بالتقرير السابق لو متاح. بنقارن القياسات المتوافقة فقط؛ غياب قياس مش معناه صفر أو إن مشكلة اتصلحت. التقارير الأصلية تفضل متاحة لحساب مالك الموقع، من غير إنشاء روابط عامة أو جمع بيانات جديدة. القياس الجزئي والنتائج الغائبة موضّحة بحدودها. [خريطة توسّع المنتج](docs/PRODUCT_ROADMAP.md).

## متغيرات البيئة

كل الإعدادات الحساسة من البيئة، مفيش أي قيمة في الكود ولا ملف `.env` متعقّب.

| المتغير | مطلوب؟ | الغرض |
| --- | --- | --- |
| `DATABASE_URL` | في الإنتاج | connection string لـPostgres (Neon). من غيره بيستخدم مخزن الذاكرة. |
| `HARIS_APP_URL` | مستحسن | أصل التطبيق في روابط الإيميل والدفع. |
| `RESEND_API_KEY` | اختياري | إرسال الإيميل عبر Resend. من غيره الرسالة بتطبع في لوج السيرفر (تطوير). |
| `HARIS_MAIL_FROM` | اختياري | المُرسِل في Resend. |
| `CRON_SECRET` | في الإنتاج | سر مسار الفحص المجدول (`Authorization: Bearer` أو `x-cron-secret`). |
| `HARIS_ADMIN_EMAILS` | اختياري | إيميلات أدمن مفصولة بفواصل (bootstrap أول أدمن). |
| `PAYMOB_SECRET_KEY` · `PAYMOB_PUBLIC_KEY` · `PAYMOB_INTEGRATION_ID` · `PAYMOB_HMAC_SECRET` | للدفع | مفاتيح Paymob. من غيرها الترقية بترجع برسالة والـwebhook بيرفض. |

الفحص المجدول: نادى المسار من أي جدولة كل ١٥ دقيقة مثلًا:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<app>/api/v1/cron/scan
```

## الحالة

| الجزء | الحالة |
| --- | --- |
| الهوية والواجهة | جاهزة |
| محرك الفحص | جاهز ومتحقق على مواقع حقيقية |
| مخطط قاعدة البيانات | جاهز ومتحقق على PGlite |
| المصادقة والـAPI | جاهز (تحقق إيميل واستعادة كلمة سر) |
| قاعدة البيانات في التشغيل | جاهزة عبر طبقة Repo: `DATABASE_URL` لـNeon، أو ذاكرة في التطوير |
| الفحص المجدول والتنبيهات | جاهز بمسار cron محمي |
| لوحة الإدارة | جاهزة (`HARIS_ADMIN_EMAILS` أول أدمن) |
| الباقات والدفع | الحدود والحصص جاهزة، والتفعيل عبر Paymob لما المفاتيح تتظبط |
| النشر | بره النطاق حاليًا |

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

## Responsible review

Start with [SECURITY.md](SECURITY.md) and [CONTRIBUTING.md](CONTRIBUTING.md), then run the existing typecheck, tests and build. Use only local fixtures or websites you own or are authorized to assess. A surface-level finding is not a penetration-test result. Check [Actions](https://github.com/moatazsmohamed/haris/actions) for actual workflow evidence.
