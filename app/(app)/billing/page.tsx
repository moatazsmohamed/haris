import { Shell } from '@/components/Shell';
import { getRepo } from '@/lib/repo-provider';
import { requireUser } from '@/lib/session';
import { PLANS } from '@/lib/plans';
import { IconCheck } from '@/components/icons';
import { startCheckout } from './actions';

export const metadata = { title: 'الباقات — حارس' };

const NOTICES: Record<string, { tone: 'ok' | 'warn'; text: string }> = {
    'payment-not-configured': {
        tone: 'warn',
        text: 'الدفع مش متظبط على السيرفر لسه. الترقية هتشتغل لما مفاتيح Paymob تتضاف.',
    },
    'checkout-failed': { tone: 'warn', text: 'مقدرناش نبدأ عملية الدفع. جرب تاني بعد شوية.' },
    'checkout-done': {
        tone: 'ok',
        text: 'رجعنا من صفحة الدفع. لو العملية نجحت، الباقة بتتفعل تلقائيًا بعد تأكيد Paymob.',
    },
};

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
    const user = await requireUser();
    const { notice: noticeKey } = await searchParams;

    const repo = await getRepo();
    const [plan, scansUsed, sites] = await Promise.all([
        repo.getPlanForUser(user.id),
        repo.getUsage(user.id, 'scan'),
        repo.listSites(user.id),
    ]);
    const notice = noticeKey ? NOTICES[noticeKey] : undefined;

    return (
        <Shell title="الباقات" subtitle="باقتك واستخدامك الشهر ده" user={user}>
            {notice ? (
                <p
                    className={`callout ${notice.tone === 'warn' ? 'callout-warn' : ''}`}
                    style={{ marginBottom: '1rem' }}
                    role="status"
                >
                    {notice.text}
                </p>
            ) : null}

            <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="row-between" style={{ marginBottom: 12 }}>
                    <h2 className="h3">الباقة الحالية: {plan.nameAr}</h2>
                    <span className="badge badge-teal">
                        {plan.priceEgp === 0 ? 'مجانية' : `${plan.priceEgp} ج.م`}
                    </span>
                </div>
                <div className="grid grid-2">
                    <div>
                        <div className="row-between tiny">
                            <span className="muted">الفحوصات الشهر ده</span>
                            <span className="num">
                                {scansUsed} / {plan.scansPerMonth}
                            </span>
                        </div>
                        <div className="bar" style={{ marginTop: 6 }}>
                            <span
                                style={{
                                    width: `${Math.min(100, (scansUsed / plan.scansPerMonth) * 100)}%`,
                                    background:
                                        scansUsed >= plan.scansPerMonth ? 'var(--grade-c)' : undefined,
                                }}
                            />
                        </div>
                    </div>
                    <div>
                        <div className="row-between tiny">
                            <span className="muted">المواقع</span>
                            <span className="num">
                                {sites.length} / {plan.maxSites}
                            </span>
                        </div>
                        <div className="bar" style={{ marginTop: 6 }}>
                            <span
                                style={{
                                    width: `${Math.min(100, (sites.length / plan.maxSites) * 100)}%`,
                                    background: sites.length >= plan.maxSites ? 'var(--grade-c)' : undefined,
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-3">
                {Object.values(PLANS).map((item) => {
                    const current = item.code === plan.code;
                    const featured = item.code === 'monthly' && !current;
                    return (
                        <article key={item.code} className={`card price-card ${featured ? 'price-card-featured' : ''}`}>
                            <div className="row-between">
                                <h2 className="h3">{item.nameAr}</h2>
                                {current ? (
                                    <span className="badge badge-teal">باقتك الحالية</span>
                                ) : item.code === 'monthly' ? (
                                    <span className="badge badge-teal">الأكثر طلبًا</span>
                                ) : null}
                            </div>
                            <p className="price">
                                {item.priceEgp === 0 ? 'مجانًا' : item.priceEgp}{' '}
                                {item.priceEgp === 0 ? null : <span className="small">جنيه</span>}
                            </p>
                            <ul>
                                <li>
                                    <IconCheck size={15} /> {item.maxSites} موقع
                                </li>
                                <li>
                                    <IconCheck size={15} /> {item.scansPerMonth} فحص في الشهر
                                </li>
                                <li>
                                    <IconCheck size={15} /> فحص كل{' '}
                                    {item.scanIntervalDays === 1 ? 'يوم' : `${item.scanIntervalDays} أيام`}
                                </li>
                            </ul>
                            {!current && item.code !== 'free' ? (
                                <form action={startCheckout} style={{ marginTop: 16 }}>
                                    <input type="hidden" name="plan" value={item.code} />
                                    <button
                                        type="submit"
                                        className={`btn ${featured ? 'btn-primary' : 'btn-ghost'} btn-block`}
                                    >
                                        رقّي للباقة
                                    </button>
                                </form>
                            ) : null}
                        </article>
                    );
                })}
            </div>

            <p className="tiny muted" style={{ marginTop: 12 }}>
                الدفع عبر Paymob. لو مفاتيح الدفع مش متظبطة على السيرفر، الترقية بترجع برسالة ومش بتخصم حاجة.
            </p>
        </Shell>
    );
}
