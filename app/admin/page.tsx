import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { formatDate } from '@/lib/demo';
import { getRepo } from '@/lib/repo-provider';
import { activationPercent, activationWindow } from '@/lib/activation';
import { isAdmin, requireUser } from '@/lib/session';
import {
    IconAlert,
    IconCheckCircle,
    IconGlobe,
    IconPlus,
    IconShield,
    IconUser,
} from '@/components/icons';
import { addBlockedDomainAction, removeBlockedDomainAction } from './actions';

export const metadata = { title: 'الإدارة — حارس' };

const SOURCE_LABELS: Record<string, string> = {
    owner_request: 'طلب صاحب النطاق',
    platform: 'المنصة',
    legal: 'قانوني',
    abuse: 'إساءة استخدام',
};

export default async function AdminPage() {
    const user = await requireUser();
    if (!isAdmin(user)) notFound();

    const repo = await getRepo();
    const window = activationWindow();
    const excludeEmails = (process.env.HARIS_ADMIN_EMAILS ?? '').split(',').map((email) => email.trim()).filter(Boolean);
    const [stats, users, blocklist, recent, activation] = await Promise.all([
        repo.countStats(),
        repo.listUsers(20),
        repo.listBlocklist(),
        repo.listRecentScans(8),
        repo.activationMetrics({ ...window, excludeEmails }),
    ]);

    return (
        <Shell
            title="الإدارة"
            subtitle="نظرة على المنصة، قائمة المنع، والفحوصات الأخيرة"
            user={user}
            action={
                <Link href="/dashboard" className="btn btn-ghost">
                    رجوع للوحة التحكم
                </Link>
            }
        >
            <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
                <div className="card">
                    <span className="stat-icon">
                        <IconUser size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">المستخدمين</p>
                        <p className="stat-value">{stats.users}</p>
                    </div>
                </div>
                <div className="card">
                    <span className="stat-icon">
                        <IconGlobe size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">المواقع</p>
                        <p className="stat-value">{stats.sites}</p>
                    </div>
                </div>
                <div className="card">
                    <span className="stat-icon">
                        <IconShield size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">الفحوصات</p>
                        <p className="stat-value">{stats.scans}</p>
                    </div>
                </div>
                <div className="card">
                    <span className="stat-icon" style={{ background: '#fdeceb', color: 'var(--sev-critical)' }}>
                        <IconAlert size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">فحوصات فاشلة</p>
                        <p className="stat-value" style={{ color: stats.failedScans ? 'var(--sev-critical)' : undefined }}>
                            {stats.failedScans}
                        </p>
                    </div>
                </div>
            </div>

            <section className="card" aria-label="تفعيل الحسابات الجديدة" style={{ marginBottom: '1rem' }}>
                <h2 className="h3">رحلة التفعيل خلال آخر ٣٠ يوم</h2>
                <p className="small muted" style={{ marginBottom: 16 }}>
                    الحسابات الجديدة غير الإدارية حسب السجلات الحالية، وكل حساب بيتحسب مرة واحدة في كل مرحلة.
                    دي أرقام مجمعة من العمليات اللي التطبيق محتاجها أصلًا، من غير تتبع زيارات أو كوكيز تحليلية.
                </p>
                {activation.signups === 0 ? (
                    <p className="small muted">لسه مفيش حسابات جديدة في الفترة دي.</p>
                ) : (
                    <div className="stack" style={{ gap: 14 }}>
                        {[
                            { label: 'حساب جديد', count: activation.signups },
                            { label: 'أضاف موقع', count: activation.siteAdded },
                            { label: 'أثبت ملكية موقع', count: activation.siteVerified },
                            { label: 'له تقرير بدرجة محفوظة لموقع متحقق', count: activation.scoredReport },
                        ].map(({ label, count }) => {
                            const percent = activationPercent(count, activation.signups) ?? 0;
                            return (
                                <div key={label}>
                                    <div className="row-between small">
                                        <span>{label}</span>
                                        <span className="num">{count} / {activation.signups} · {percent}%</span>
                                    </div>
                                    <div className="bar" aria-hidden="true">
                                        <span style={{ width: `${percent}%`, background: 'var(--teal)' }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                <p className="tiny muted" style={{ marginTop: 14 }}>
                    تحقق الإيميل (مؤشر منفصل): {activation.emailVerified} / {activation.signups}.
                    التقرير المحفوظ مش دليل إن صاحبه فتحه أو استفاد منه. الأرقام بتتغير مع الحذف وحالة الموقع.
                </p>
            </section>

            <div className="grid grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                    <h2 className="h3" style={{ marginBottom: 12 }}>قائمة منع النطاقات</h2>
                    <form action={addBlockedDomainAction} className="row" style={{ gap: 8, marginBottom: 12 }}>
                        <input
                            className="input"
                            style={{ flex: 2, minWidth: 140 }}
                            dir="ltr"
                            name="domain"
                            placeholder="example.com"
                            required
                            aria-label="النطاق الممنوع"
                        />
                        <input
                            className="input"
                            style={{ flex: 2, minWidth: 120 }}
                            name="reason"
                            placeholder="السبب (اختياري)"
                            aria-label="سبب المنع"
                        />
                        <button type="submit" className="btn btn-primary btn-sm">
                            <IconPlus size={15} />
                            منع
                        </button>
                    </form>

                    {blocklist.length ? (
                        <div className="stack" style={{ gap: 0 }}>
                            {blocklist.map((item) => (
                                <div key={item.domain} className="row-between" style={{ padding: '0.45rem 0', borderTop: '1px solid var(--hairline)' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <p className="hostname small" style={{ fontWeight: 600 }}>
                                            {item.domain}
                                        </p>
                                        <p className="tiny muted">
                                            {item.reason} · {SOURCE_LABELS[item.source] ?? item.source} · {formatDate(item.createdAt)}
                                        </p>
                                    </div>
                                    <form action={removeBlockedDomainAction}>
                                        <input type="hidden" name="domain" value={item.domain} />
                                        <button type="submit" className="btn btn-quiet btn-sm">
                                            شيل
                                        </button>
                                    </form>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="small muted">القايمة فاضية. أي نطاق يتضاف هنا بيتمنع من الفحص وتكوين المواقع فوقه.</p>
                    )}
                </div>

                <div className="card">
                    <h2 className="h3" style={{ marginBottom: 12 }}>آخر الفحوصات</h2>
                    {recent.length ? (
                        <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>الموقع</th>
                                    <th>الحالة</th>
                                    <th>الدرجة</th>
                                    <th>التاريخ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recent.map((scan) => (
                                    <tr key={scan.id}>
                                        <td className="hostname">{scan.hostname}</td>
                                        <td>
                                            {scan.status === 'succeeded' ? (
                                                <span className="badge badge-teal">ناجح</span>
                                            ) : scan.status === 'failed' ? (
                                                <span className="badge badge-critical">فاشل</span>
                                            ) : (
                                                <span className="badge badge-neutral">{scan.status}</span>
                                            )}
                                        </td>
                                        <td className="num">{scan.score ?? '—'}</td>
                                        <td className="tiny muted">{scan.finishedAt ? formatDate(scan.finishedAt) : '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        </div>
                    ) : (
                        <p className="small muted">مفيش فحوصات لسه.</p>
                    )}
                </div>
            </div>

            <div className="card" style={{ marginTop: '1rem' }}>
                <h2 className="h3" style={{ marginBottom: 12 }}>المستخدمين</h2>
                {users.length ? (
                    <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>الإيميل</th>
                                <th>الدور</th>
                                <th>الإيميل متحقق</th>
                                <th>تاريخ التسجيل</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((account) => (
                                <tr key={account.id}>
                                    <td dir="ltr" style={{ textAlign: 'start' }}>
                                        {account.email}
                                    </td>
                                    <td>
                                        <span className={`badge ${isAdmin(account) ? 'badge-forest' : 'badge-neutral'}`}>
                                            {isAdmin(account) ? 'أدمن' : 'صاحب حساب'}
                                        </span>
                                    </td>
                                    <td>
                                        {account.emailVerified ? (
                                            <IconCheckCircle size={16} style={{ color: 'var(--grade-a)' }} />
                                        ) : (
                                            <span className="tiny muted">لا</span>
                                        )}
                                    </td>
                                    <td className="tiny muted">{formatDate(account.createdAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    </div>
                ) : (
                    <p className="small muted">مفيش مستخدمين لسه.</p>
                )}
            </div>
        </Shell>
    );
}
