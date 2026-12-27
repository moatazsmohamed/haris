import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';
import { ScoreRing } from '@/components/ScoreRing';
import { SeverityBadge } from '@/components/SeverityBadge';
import {
    IconAlert,
    IconArrow,
    IconCheck,
    IconFileText,
    IconGlobe,
    IconKey,
    IconLock,
    IconShield,
} from '@/components/icons';

const CHECKS = [
    {
        title: 'الشهادة والتشفير',
        points: '٢٥ نقطة',
        icon: IconLock,
        body: 'صلاحية الشهادة، مطابقتها للنطاق، الأيام المتبقية، وإصدارات TLS القديمة.',
    },
    {
        title: 'هيدرز الأمان',
        points: '٣٠ نقطة',
        icon: IconShield,
        body: 'CSP وHSTS وحماية الإطار وnosniff وسياسة الـReferrer وصلاحيات المتصفح.',
    },
    {
        title: 'الكوكيز',
        points: '٢٠ نقطة',
        icon: IconKey,
        body: 'Secure وHttpOnly وSameSite على كوكيز الجلسة، بالاسم مش بالقيمة.',
    },
    {
        title: 'الإصدارات المكشوفة',
        points: '١٥ نقطة',
        icon: IconAlert,
        body: 'لافتة السيرفر وX-Powered-By ومكتبات الواجهة القديمة اللي بتعلن عن نفسها.',
    },
    {
        title: 'البريد والـDNS',
        points: '١٠ نقاط',
        icon: IconGlobe,
        body: 'SPF وDMARC، عشان محدش يبعت إيميل باسم نطاقك.',
    },
];

const STEPS = [
    {
        title: 'ضيف موقعك',
        icon: IconGlobe,
        body: 'اكتب الرابط، وإحنا بنتأكد إنه نطاق حقيقي مش IP ولا نطاق محلي.',
    },
    {
        title: 'أثبت ملكيته',
        icon: IconKey,
        body: 'سجل TXT أو ملف صغير أو وسم في الصفحة. مفيش فحص قبل الخطوة دي.',
    },
    {
        title: 'استلم التقرير',
        icon: IconFileText,
        body: 'درجة من ١٠٠، وكل نقطة بشرح عربي وخطوات إصلاح والدليل اللي اتقاس.',
    },
];

const FAQ = [
    {
        q: 'هو ده اختبار اختراق؟',
        a: 'لا. حارس بيفحص اللي أي حد شايفه من بره الموقع: الشهادة، الهيدرز، الكوكيز، الإصدارات المعلنة، وإعدادات البريد. مش بيفحص بورتات ولا مسارات مخفية ولا حقن، ومش بيحاول يستغل أي حاجة.',
    },
    {
        q: 'إزاي بتتأكدوا إن الموقع بتاعي؟',
        a: 'قبل أي فحص لازم تثبت الملكية بواحدة من تلات طرق: سجل TXT على النطاق، ملف على /.well-known/، أو وسم meta في الصفحة الرئيسية. من غير الخطوة دي مفيش فحص خالص.',
    },
    {
        q: 'بتخزنوا إيه من بياناتي؟',
        a: 'بنحفظ بيانات الحساب والموقع اللي بتضيفه والقيم المقاسة للتقرير: الهيدرز، أعلام الكوكيز وأسماؤها (مش قيمها)، بيانات الشهادة، إصدارات المكتبات، وسجلات البريد. محتوى صفحاتك مش بيتخزن. إدارة حارس بتراجع أعداد مجمعة من الحسابات والمواقع والتقارير لتحسين الخدمة، من غير تتبع زيارات أو كوكيز تحليلية جديدة.',
    },
    {
        q: 'الدرجة دي ضمان أمان؟',
        a: 'لا. الدرجة بتقيس إعدادات ظاهرة من بره في لحظة معينة. هي نقطة بداية واضحة وفهم أفضل، مش شهادة أمان ومش بديل عن اختبار اختراق أو مراجعة كود.',
    },
    {
        q: 'الأسعار نهائية؟',
        a: 'الأرقام المعروضة للعرض بس، والدفع مش مفعّل في النسخة دي. الخطة المجانية (موقع واحد وفحص أسبوعي) هي اللي شغالة، والباقي بيتظبط قبل الإطلاق.',
    },
];

export default function LandingPage() {
    return (
        <div>
            <a href="#main" className="skip-link">
                تخطَّ إلى المحتوى
            </a>

            <header className="site-header">
                <div className="wrap site-header-inner">
                    <Link href="/" style={{ textDecoration: 'none' }} aria-label="حارس — الرئيسية">
                        <BrandLockup size={32} />
                    </Link>
                    <nav className="header-nav" aria-label="روابط الصفحة">
                        <a href="#how">كيف بيشتغل</a>
                        <a href="#checks">اللي بيتفحص</a>
                        <a href="#pricing">الأسعار</a>
                        <a href="#faq">الأسئلة</a>
                    </nav>
                    <div className="row" style={{ gap: 8 }}>
                        <Link href="/login" className="btn btn-ghost btn-sm">
                            دخول
                        </Link>
                        <Link href="/dashboard" className="btn btn-dark btn-sm">
                            لوحة التحكم
                        </Link>
                    </div>
                </div>
            </header>

            <main id="main">
                <section className="hero">
                    <div className="wrap hero-grid">
                        <div className="stack-lg">
                            <div>
                                <span className="eyebrow">
                                    <IconLock size={14} />
                                    فحص بعد إثبات الملكية
                                </span>
                                <h1 style={{ marginTop: 16 }}>
                                    اعرف موقعك <span className="hl">آمن ولا لأ</span>.
                                    <br />
                                    بالعربي، وبخطوات تتنفذ.
                                </h1>
                                <p className="lead" style={{ marginTop: 16 }}>
                                    حارس بيفحص اللي أي حد شايفه من بره: الشهادة، هيدرز الأمان، الكوكيز،
                                    الإصدارات المكشوفة، وإعدادات البريد. وبيديك درجة من ١٠٠، وشرح لكل نقطة،
                                    وخطوات إصلاح مكتوبة لصاحب الموقع مش لمهندس أمن.
                                </p>
                            </div>

                            <div className="row">
                                <Link href="/sites/new" className="btn btn-primary btn-lg">
                                    افحص موقعك
                                    <IconArrow size={18} />
                                </Link>
                                <Link href="/scans/icpc-hub" className="btn btn-ghost btn-lg">
                                    شوف تقرير تجريبي
                                </Link>
                            </div>

                            <ul
                                className="small muted"
                                style={{ paddingInlineStart: 0, listStyle: 'none', display: 'grid', gap: 6 }}
                            >
                                <li className="row" style={{ gap: 8 }}>
                                    <IconCheck size={16} /> مفيش فحص لموقع مش متحقق، ولا اختراق، ولا تخمين.
                                </li>
                                <li className="row" style={{ gap: 8 }}>
                                    <IconCheck size={16} /> بنخزّن اللي اتقاس بس، مش محتوى صفحاتك.
                                </li>
                                <li className="row" style={{ gap: 8 }}>
                                    <IconCheck size={16} /> فحص سطحي، مش بديل لاختبار اختراق.
                                </li>
                            </ul>
                        </div>

                        <div className="card demo-card" aria-label="عينة من التقرير">
                            <div className="row-between" style={{ marginBottom: 16 }}>
                                <div>
                                    <p className="tiny muted" style={{ margin: 0 }}>
                                        تقرير تجريبي
                                    </p>
                                    <p className="hostname" style={{ fontWeight: 600 }}>
                                        icpc-hub.vercel.app
                                    </p>
                                </div>
                                <span className="badge badge-teal">١٨ ديسمبر</span>
                            </div>

                            <div className="row" style={{ gap: 18, alignItems: 'center' }}>
                                <ScoreRing score={62} grade="C" size={124} />
                                <div className="stack" style={{ gap: 10, flex: 1, minWidth: 160 }}>
                                    <div className="row-between tiny">
                                        <span className="muted">هيدرز الأمان</span>
                                        <span className="num">11 / 30</span>
                                    </div>
                                    <div className="bar">
                                        <span style={{ width: '37%', background: 'var(--grade-f)' }} />
                                    </div>
                                    <div className="row-between tiny">
                                        <span className="muted">الكوكيز</span>
                                        <span className="num">12 / 20</span>
                                    </div>
                                    <div className="bar">
                                        <span style={{ width: '60%', background: 'var(--grade-c)' }} />
                                    </div>
                                    <div className="row-between tiny">
                                        <span className="muted">الشهادة والتشفير</span>
                                        <span className="num">25 / 25</span>
                                    </div>
                                    <div className="bar">
                                        <span style={{ width: '100%', background: 'var(--grade-a)' }} />
                                    </div>
                                </div>
                            </div>

                            <hr className="divider" />

                            <div className="stack" style={{ gap: 10 }}>
                                <div className="row-between">
                                    <span className="small">سياسة CSP غير موجودة</span>
                                    <SeverityBadge severity="high" />
                                </div>
                                <div className="row-between">
                                    <span className="small">كوكي بيتبعت بدون Secure</span>
                                    <SeverityBadge severity="high" />
                                </div>
                                <div className="row-between">
                                    <span className="small">هيدر HSTS غير موجود</span>
                                    <SeverityBadge severity="medium" />
                                </div>
                            </div>

                            <Link
                                href="/scans/icpc-hub"
                                className="btn btn-quiet btn-sm"
                                style={{ marginTop: 10, alignSelf: 'flex-start' }}
                            >
                                افتح التقرير الكامل
                                <IconArrow size={15} />
                            </Link>
                        </div>
                    </div>

                    <div className="wrap">
                        <div className="trust-strip" aria-label="أرقام سريعة">
                            <div>
                                <div className="trust-value">٥ فئات</div>
                                <div className="tiny muted">شهادة · هيدرز · كوكيز · إصدارات · بريد</div>
                            </div>
                            <div>
                                <div className="trust-value">١٠٠ نقطة</div>
                                <div className="tiny muted">درجة واحدة مفهومة بتقييم حرف</div>
                            </div>
                            <div>
                                <div className="trust-value">عربي بالكامل</div>
                                <div className="tiny muted">واجهة RTL وشرح لكل نقطة</div>
                            </div>
                            <div>
                                <div className="trust-value">ملكية إجباري</div>
                                <div className="tiny muted">مفيش فحص قبل ما تثبت الموقع بتاعك</div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="section" id="how">
                    <div className="wrap">
                        <div className="section-head">
                            <div>
                                <span className="section-kicker">
                                    <IconShield size={15} />
                                    ٣ خطوات
                                </span>
                                <h2>كيف بيشتغل</h2>
                                <p className="lead" style={{ marginTop: 8 }}>
                                    تلات خطوات، وأولها إثبات الملكية. القاعدة دي مش شكليات، هي الفرق بين منتج
                                    وجريمة.
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-3">
                            {STEPS.map((step, index) => {
                                const Icon = step.icon;
                                return (
                                    <article key={step.title} className="card card-hover">
                                        <div className="row-between" style={{ marginBottom: 10 }}>
                                            <span className="feature-icon">
                                                <Icon size={20} />
                                            </span>
                                            <span className="num tiny muted">0{index + 1}</span>
                                        </div>
                                        <h3>{step.title}</h3>
                                        <p className="muted small" style={{ marginTop: 6 }}>
                                            {step.body}
                                        </p>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section
                    className="section"
                    id="checks"
                    style={{
                        background: 'var(--surface)',
                        borderTop: '1px solid var(--hairline)',
                        borderBottom: '1px solid var(--hairline)',
                    }}
                >
                    <div className="wrap">
                        <div className="section-head">
                            <div>
                                <span className="section-kicker">
                                    <IconLock size={15} />
                                    نطاق الفحص
                                </span>
                                <h2>اللي بيتفحص</h2>
                            </div>
                            <span className="badge badge-neutral">١٠٠ نقطة موزعة على ٥ فئات</span>
                        </div>
                        <div className="grid grid-3">
                            {CHECKS.map((check) => {
                                const Icon = check.icon;
                                return (
                                    <article key={check.title} className="card card-hover">
                                        <div className="row-between">
                                            <span className="feature-icon">
                                                <Icon size={20} />
                                            </span>
                                            <span className="badge badge-teal num">{check.points}</span>
                                        </div>
                                        <h3 style={{ marginTop: 12 }}>{check.title}</h3>
                                        <p className="muted small" style={{ marginTop: 6 }}>
                                            {check.body}
                                        </p>
                                    </article>
                                );
                            })}
                            <article className="card" style={{ background: 'var(--sand)', border: 0 }}>
                                <div className="row" style={{ gap: 8 }}>
                                    <IconAlert size={18} />
                                    <h3>اللي مش بيتفحص</h3>
                                </div>
                                <p className="muted small" style={{ marginTop: 8 }}>
                                    البورتات المفتوحة، المسارات المخفية، والحقن. دي اختبار اختراق، ومحتاجة إذن
                                    وإطار مختلف.
                                </p>
                                <Link href="/scans/icpc-hub" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>
                                    شوف تقرير حقيقي
                                    <IconArrow size={15} />
                                </Link>
                            </article>
                        </div>
                    </div>
                </section>

                <section className="section" id="pricing">
                    <div className="wrap">
                        <div className="section-head">
                            <div>
                                <span className="section-kicker">
                                    <IconKey size={15} />
                                    الباقات
                                </span>
                                <h2>الأسعار</h2>
                                <p className="lead" style={{ marginTop: 8 }}>
                                    ابدأ مجانًا بموقع واحد. الاشتراك بيضيف مواقع أكتر وفحص أقرب وتنبيهات.
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-3">
                            <article className="card price-card">
                                <h3>مجاني</h3>
                                <p className="price">مجانًا</p>
                                <ul>
                                    <li>
                                        <IconCheck size={15} /> موقع واحد
                                    </li>
                                    <li>
                                        <IconCheck size={15} /> فحص أسبوعي
                                    </li>
                                    <li>
                                        <IconCheck size={15} /> تقرير كامل وشرح لكل نقطة
                                    </li>
                                </ul>
                            </article>

                            <article className="card price-card price-card-featured">
                                <div className="row-between">
                                    <h3>شهري</h3>
                                    <span className="badge badge-teal">الأكثر طلبًا</span>
                                </div>
                                <p className="price">
                                    ١٩٩ <span className="small">جنيه / شهر</span>
                                </p>
                                <ul>
                                    <li>
                                        <IconCheck size={15} /> خمسة مواقع
                                    </li>
                                    <li>
                                        <IconCheck size={15} /> فحص يومي وتنبيه لما الدرجة تنزل
                                    </li>
                                    <li>
                                        <IconCheck size={15} /> تقرير PDF وواجهة API
                                    </li>
                                </ul>
                                <Link href="/signup" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                                    ابدأ الآن
                                </Link>
                            </article>

                            <article className="card price-card">
                                <h3>سنوي</h3>
                                <p className="price">
                                    ١٩٩٠ <span className="small muted">جنيه / سنة</span>
                                </p>
                                <ul>
                                    <li>
                                        <IconCheck size={15} /> نفس الشهري بشهرين مجانًا
                                    </li>
                                    <li>
                                        <IconCheck size={15} /> أولوية في الدعم
                                    </li>
                                    <li>
                                        <IconCheck size={15} /> تقرير PDF وواجهة API
                                    </li>
                                </ul>
                            </article>
                        </div>
                        <p className="tiny muted" style={{ marginTop: 12 }}>
                            الدفع مش مفعّل في النسخة دي. الأرقام للعرض لحد ما نتفق على التسعير النهائي.
                        </p>
                    </div>
                </section>

                <section className="section" id="faq" style={{ paddingTop: 0 }}>
                    <div className="wrap">
                        <div className="section-head">
                            <div>
                                <span className="section-kicker">
                                    <IconAlert size={15} />
                                    قبل ما تبدأ
                                </span>
                                <h2>أسئلة شائعة</h2>
                            </div>
                        </div>
                        <div className="faq">
                            {FAQ.map((item) => (
                                <details key={item.q}>
                                    <summary>{item.q}</summary>
                                    <p>{item.a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="section" style={{ paddingTop: 0 }}>
                    <div className="wrap">
                        <div className="panel row-between" style={{ padding: '1.25rem 1.5rem' }}>
                            <div className="row" style={{ gap: 12 }}>
                                <span className="feature-icon" style={{ background: 'var(--surface)' }}>
                                    <IconShield size={20} />
                                </span>
                                <div>
                                    <p style={{ fontWeight: 600 }}>صاحب موقع ومش عايزه يتفحص؟</p>
                                    <p className="muted small">ابعتلنا النطاق، وبيتضاف لقائمة المنع لكل الحسابات.</p>
                                </div>
                            </div>
                            <Link href="/sites/new" className="btn btn-ghost">
                                ابدأ من هنا
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="section" style={{ paddingTop: 0 }}>
                    <div className="wrap">
                        <div className="cta-band">
                            <div>
                                <h2>جاهز تعرف موقعك واقف فين؟</h2>
                                <p className="small">ضيف موقعك، أثبت ملكيته، واستلم تقرير مفهوم في دقايق.</p>
                            </div>
                            <div className="row" style={{ gap: 10 }}>
                                <Link href="/sites/new" className="btn btn-primary btn-lg">
                                    ابدأ الفحص
                                    <IconArrow size={18} />
                                </Link>
                                <Link href="/dashboard" className="btn btn-ghost btn-lg">
                                    لوحة التحكم
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="footer">
                <div className="wrap">
                    <div className="footer-grid">
                        <div>
                            <BrandLockup size={30} />
                            <p className="small" style={{ marginTop: 10, maxWidth: '22rem' }}>
                                منصة عربية لفحص أمان المواقع، بتقرير مفهوم لصاحب الموقع. مش بديل لاختبار
                                اختراق، ومفيش فحص بدون إثبات ملكية.
                            </p>
                        </div>
                        <div>
                            <h3>المنتج</h3>
                            <ul>
                                <li>
                                    <a href="#how">كيف بيشتغل</a>
                                </li>
                                <li>
                                    <a href="#checks">اللي بيتفحص</a>
                                </li>
                                <li>
                                    <a href="#pricing">الأسعار</a>
                                </li>
                                <li>
                                    <Link href="/scans/icpc-hub">تقرير تجريبي</Link>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h3>المساحة</h3>
                            <ul>
                                <li>
                                    <Link href="/dashboard">لوحة التحكم</Link>
                                </li>
                                <li>
                                    <Link href="/sites/new">إضافة موقع</Link>
                                </li>
                                <li>
                                    <Link href="/login">دخول</Link>
                                </li>
                                <li>
                                    <Link href="/signup">حساب جديد</Link>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h3>القواعد</h3>
                            <ul>
                                <li>فحص سطحي، مش شهادة أمان</li>
                                <li>مفيش فحص بدون إثبات ملكية</li>
                                <li>مفيش تخزين لمحتوى الصفحات</li>
                                <li>ترخيص MIT</li>
                            </ul>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <span>حارس — نسخة تطوير ٠.١</span>
                        <span className="row" style={{ gap: 10 }}>
                            <span>فحص سطحي، مش شهادة أمان</span>
                            <span>·</span>
                            <span>YOUR WEBSITE. UNDER WATCH</span>
                        </span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
