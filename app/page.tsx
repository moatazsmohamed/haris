import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';
import { ScoreRing } from '@/components/ScoreRing';
import { SeverityBadge } from '@/components/SeverityBadge';
import { IconAlert, IconCheck, IconLock, IconShield } from '@/components/icons';

const CHECKS = [
    {
        title: 'الشهادة والتشفير',
        points: '٢٥ نقطة',
        body: 'صلاحية الشهادة، مطابقتها للنطاق، الأيام المتبقية، وإصدارات TLS القديمة.',
    },
    {
        title: 'هيدرز الأمان',
        points: '٣٠ نقطة',
        body: 'CSP وHSTS وحماية الإطار وnosniff وسياسة الـReferrer وصلاحيات المتصفح.',
    },
    {
        title: 'الكوكيز',
        points: '٢٠ نقطة',
        body: 'Secure وHttpOnly وSameSite على كوكيز الجلسة، بالاسم مش بالقيمة.',
    },
    {
        title: 'الإصدارات المكشوفة',
        points: '١٥ نقطة',
        body: 'لافتة السيرفر وX-Powered-By ومكتبات الواجهة القديمة اللي بتعلن عن نفسها.',
    },
    {
        title: 'البريد والـDNS',
        points: '١٠ نقاط',
        body: 'SPF وDMARC، عشان محدش يبعت إيميل باسم نطاقك.',
    },
];

const STEPS = [
    {
        title: 'ضيف موقعك',
        body: 'اكتب الرابط، وإحنا بنتأكد إنه نطاق حقيقي مش IP ولا نطاق محلي.',
    },
    {
        title: 'أثبت ملكيته',
        body: 'سجل TXT أو ملف صغير أو وسم في الصفحة. مفيش فحص قبل الخطوة دي.',
    },
    {
        title: 'استلم التقرير',
        body: 'درجة من ١٠٠، وكل نقطة بشرح عربي وخطوات إصلاح والدليل اللي اتقاس.',
    },
];

export default function LandingPage() {
    return (
        <div>
            <header className="site-header">
                <div className="wrap site-header-inner">
                    <Link href="/" style={{ textDecoration: 'none' }}>
                        <BrandLockup size={32} />
                    </Link>
                    <nav className="row" style={{ gap: 18 }}>
                        <a href="#how" className="small muted" style={{ color: 'var(--muted)' }}>
                            كيف بيشتغل
                        </a>
                        <a href="#checks" className="small muted" style={{ color: 'var(--muted)' }}>
                            اللي بيتفحص
                        </a>
                        <a href="#pricing" className="small muted" style={{ color: 'var(--muted)' }}>
                            الأسعار
                        </a>
                    </nav>
                    <Link href="/dashboard" className="btn btn-dark">
                        لوحة التحكم
                    </Link>
                </div>
            </header>

            <main>
                <section className="hero">
                    <div className="wrap hero-grid">
                        <div className="stack-lg">
                            <div>
                                <span className="eyebrow">
                                    <IconLock size={14} />
                                    فحص بعد إثبات الملكية
                                </span>
                                <h1 style={{ marginTop: 16 }}>
                                    اعرف موقعك آمن ولا لأ.
                                    <br />
                                    بالعربي، وبخطوات تتنفذ.
                                </h1>
                                <p className="lead" style={{ marginTop: 16 }}>
                                    حارس بيفحص اللي أي حد شايفه من بره: الشهادة، هيدرز الأمان، الكوكيز، الإصدارات
                                    المكشوفة، وإعدادات البريد. وبيديك درجة من ١٠٠، وشرح لكل نقطة، وخطوات إصلاح
                                    مكتوبة لصاحب الموقع مش لمهندس أمن.
                                </p>
                            </div>

                            <div className="row">
                                <Link href="/sites/new" className="btn btn-primary">
                                    افحص موقعك
                                </Link>
                                <Link href="/scans/icpc-hub" className="btn btn-ghost">
                                    شوف تقرير تجريبي
                                </Link>
                            </div>

                            <ul className="small muted" style={{ paddingInlineStart: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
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

                        <div className="card" style={{ padding: '1.5rem' }}>
                            <div className="row-between" style={{ marginBottom: 16 }}>
                                <div>
                                    <p className="tiny muted" style={{ margin: 0 }}>
                                        تقرير تجريبي
                                    </p>
                                    <p style={{ fontWeight: 600 }}>icpc-hub.vercel.app</p>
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
                        </div>
                    </div>
                </section>

                <section className="section" id="how">
                    <div className="wrap">
                        <h2>كيف بيشتغل</h2>
                        <p className="lead" style={{ marginTop: 8 }}>
                            تلات خطوات، وأولها إثبات الملكية. القاعدة دي مش شكليات، هي الفرق بين منتج وجريمة.
                        </p>
                        <ol className="steps" style={{ marginTop: 24 }}>
                            {STEPS.map((step) => (
                                <li key={step.title} className="card">
                                    <span>
                                        <span style={{ fontWeight: 600, display: 'block' }}>{step.title}</span>
                                        <span className="muted small">{step.body}</span>
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section className="section" id="checks" style={{ background: 'var(--surface)', borderTop: '1px solid var(--hairline)', borderBottom: '1px solid var(--hairline)' }}>
                    <div className="wrap">
                        <div className="row-between">
                            <h2>اللي بيتفحص</h2>
                            <span className="badge badge-neutral">١٠٠ نقطة موزعة</span>
                        </div>
                        <div className="grid grid-3" style={{ marginTop: 20 }}>
                            {CHECKS.map((check) => (
                                <article key={check.title} className="card">
                                    <div className="row-between">
                                        <h3>{check.title}</h3>
                                        <span className="badge badge-teal num">{check.points}</span>
                                    </div>
                                    <p className="muted small" style={{ marginTop: 8 }}>
                                        {check.body}
                                    </p>
                                </article>
                            ))}
                            <article className="card" style={{ background: 'var(--sand)', border: 0 }}>
                                <div className="row" style={{ gap: 8 }}>
                                    <IconAlert size={18} />
                                    <h3>اللي مش بيتفحص</h3>
                                </div>
                                <p className="muted small" style={{ marginTop: 8 }}>
                                    البورتات المفتوحة، المسارات المخفية، والحقن. دي اختبار اختراق، ومحتاجة إذن
                                    وإطار مختلف.
                                </p>
                            </article>
                        </div>
                    </div>
                </section>

                <section className="section" id="pricing">
                    <div className="wrap">
                        <h2>الأسعار</h2>
                        <div className="grid grid-3" style={{ marginTop: 20 }}>
                            <article className="card">
                                <h3>مجاني</h3>
                                <p className="num" style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--forest)', marginTop: 8 }}>
                                    ٠ <span className="small muted">جنيه</span>
                                </p>
                                <ul className="small muted" style={{ marginTop: 12 }}>
                                    <li>موقع واحد</li>
                                    <li>فحص أسبوعي</li>
                                    <li>تقرير كامل وشرح لكل نقطة</li>
                                </ul>
                            </article>
                            <article className="card" style={{ borderColor: 'var(--teal)' }}>
                                <div className="row-between">
                                    <h3>شهري</h3>
                                    <span className="badge badge-teal">الأكثر طلبًا</span>
                                </div>
                                <p className="num" style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--forest)', marginTop: 8 }}>
                                    ١٩٩ <span className="small muted">جنيه / شهر</span>
                                </p>
                                <ul className="small muted" style={{ marginTop: 12 }}>
                                    <li>خمسة مواقع</li>
                                    <li>فحص يومي وتنبيه لما الدرجة تنزل</li>
                                    <li>تقرير PDF وواجهة API</li>
                                </ul>
                            </article>
                            <article className="card">
                                <h3>سنوي</h3>
                                <p className="num" style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--forest)', marginTop: 8 }}>
                                    ١٩٩٠ <span className="small muted">جنيه / سنة</span>
                                </p>
                                <ul className="small muted" style={{ marginTop: 12 }}>
                                    <li>نفس الشهري بشهرين مجانًا</li>
                                    <li>أولوية في الدعم</li>
                                </ul>
                            </article>
                        </div>
                        <p className="tiny muted" style={{ marginTop: 12 }}>
                            الدفع مش مفعّل في النسخة دي. الأرقام للعرض لحد ما نتفق على التسعير النهائي.
                        </p>
                    </div>
                </section>

                <section className="section" style={{ paddingTop: 0 }}>
                    <div className="wrap">
                        <div className="panel row-between" style={{ padding: '1.5rem' }}>
                            <div className="row" style={{ gap: 12 }}>
                                <IconShield size={22} />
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
            </main>

            <footer className="footer">
                <div className="wrap row-between">
                    <span>حارس — نسخة تطوير ٠.١</span>
                    <span className="row" style={{ gap: 16 }}>
                        <span>فحص سطحي، مش شهادة أمان</span>
                        <span>·</span>
                        <span>مفيش فحص بدون إثبات ملكية</span>
                    </span>
                </div>
            </footer>
        </div>
    );
}
