import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { VerifyEmailBanner } from '@/components/VerifyEmailBanner';
import { formatDate } from '@/lib/demo';
import { getRepo } from '@/lib/repo-provider';
import { isAdmin, requireUser } from '@/lib/session';
import { runScan } from '@/app/actions/scan';
import type { NotificationView } from '@/lib/repo';
import { IconAlert, IconCheckCircle, IconClock, IconPlus, IconShield } from '@/components/icons';

export const metadata = { title: 'لوحة التحكم — حارس' };

function notificationLabel(item: NotificationView): string {
    const host = item.hostname ?? 'موقعك';
    switch (item.kind) {
        case 'score_drop':
            return `الدرجة نزلت على ${host}: ${String(item.payload.from ?? '؟')} ← ${String(item.payload.to ?? '؟')}`;
        case 'new_critical':
            return `ثغرات حرجة جديدة على ${host}`;
        case 'scan_failed':
            return `فحص فشل على ${host}`;
        case 'verify_ok':
            return `ملكية ${host} اتأكدت`;
        default:
            return 'تنبيه جديد';
    }
}

function notificationTone(kind: NotificationView['kind']): string {
    if (kind === 'scan_failed') return 'var(--sev-critical)';
    if (kind === 'new_critical') return 'var(--sev-high)';
    if (kind === 'score_drop') return 'var(--sev-medium)';
    return 'var(--teal)';
}

export default async function DashboardPage() {
    const user = await requireUser();
    const repo = await getRepo();
    const sites = await repo.listSites(user.id);
    const notifications = await repo.listNotifications(user.id, 4);

    const verified = sites.filter((site) => site.status === 'verified');
    const average = verified.length
        ? Math.round(verified.reduce((sum, site) => sum + (site.score ?? 0), 0) / verified.length)
        : 0;
    const totalFindings = sites.reduce((sum, site) => sum + (site.findingsCount ?? 0), 0);

    return (
        <Shell
            title="لوحة التحكم"
            subtitle="مواقعك وحالتها في نظرة واحدة"
            user={user}
            action={
                <div className="row" style={{ gap: 8 }}>
                    {isAdmin(user) ? (
                        <Link href="/admin" className="btn btn-ghost">
                            الإدارة
                        </Link>
                    ) : null}
                    <Link href="/sites/new" className="btn btn-primary">
                        <IconPlus size={17} />
                        إضافة موقع
                    </Link>
                </div>
            }
        >
            {!user.emailVerified ? <VerifyEmailBanner /> : null}

            {notifications.length ? (
                <div className="card" style={{ marginBottom: '1rem' }}>
                    <div className="row-between" style={{ marginBottom: 8 }}>
                        <h2 className="h3">آخر التنبيهات</h2>
                        <span className="badge badge-neutral">{notifications.length}</span>
                    </div>
                    <div className="stack" style={{ gap: 6 }}>
                        {notifications.map((item) => (
                            <div key={item.id} className="row-between small">
                                <span className="row" style={{ gap: 8, minWidth: 0 }}>
                                    <span
                                        className="severity-dot"
                                        style={{ color: notificationTone(item.kind) }}
                                        aria-hidden
                                    />
                                    <span>{notificationLabel(item)}</span>
                                </span>
                                <span className="tiny muted" style={{ flex: 'none' }}>
                                    {formatDate(item.createdAt)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            <div className="stats">
                <div className="card">
                    <span className="stat-icon">
                        <IconShield size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">متوسط الدرجة</p>
                        <p className="stat-value">{average}</p>
                    </div>
                </div>
                <div className="card">
                    <span className="stat-icon">
                        <IconCheckCircle size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">مواقع متحققة</p>
                        <p className="stat-value">
                            {verified.length} <span className="small muted">من {sites.length}</span>
                        </p>
                    </div>
                </div>
                <div className="card">
                    <span className="stat-icon" style={{ background: '#fdeceb', color: 'var(--sev-critical)' }}>
                        <IconAlert size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">نتائج مفتوحة</p>
                        <p className="stat-value" style={{ color: totalFindings ? 'var(--sev-high)' : 'var(--forest)' }}>
                            {totalFindings}
                        </p>
                    </div>
                </div>
            </div>

            {sites.length === 0 ? (
                <div className="empty" style={{ padding: '3rem 1rem' }}>
                    <span className="feature-icon" style={{ margin: '0 auto 12px' }}>
                        <IconShield size={22} />
                    </span>
                    <p style={{ fontWeight: 600, marginBottom: 4 }}>لسه مفيش مواقع</p>
                    <p className="muted small" style={{ marginBottom: 16 }}>
                        ضيف أول موقع، أثبت ملكيته، وسيبنا نطلع لك تقرير مفهوم.
                    </p>
                    <Link href="/sites/new" className="btn btn-primary">
                        <IconPlus size={17} />
                        ضيف موقعك الأول
                    </Link>
                </div>
            ) : (
                <div className="grid grid-2">
                    {sites.map((site) => (
                        <article key={site.id} className="card card-hover">
                            <div className="row-between" style={{ alignItems: 'center' }}>
                                <h2 className="h3 hostname" style={{ margin: 0 }}>
                                    {site.hostname}
                                </h2>
                                {site.status === 'verified' ? (
                                    <span className="badge badge-teal">الملكية متأكدة</span>
                                ) : (
                                    <span className="badge badge-neutral">مستني إثبات الملكية</span>
                                )}
                            </div>

                            <div className="row" style={{ gap: 16, marginTop: 14, alignItems: 'center' }}>
                                {site.score !== null ? (
                                    <ScoreRing score={site.score} grade={site.grade} size={84} />
                                ) : (
                                    <span className="badge badge-neutral">مفيش درجة</span>
                                )}
                                <div className="stack" style={{ gap: 4, flex: 1, minWidth: 140 }}>
                                    <span className="small muted row" style={{ gap: 6 }}>
                                        <IconClock size={14} />
                                        آخر فحص: {site.lastScanAt ? formatDate(site.lastScanAt) : 'لسه ما اتعملش'}
                                    </span>
                                    <span className="small muted">
                                        {new Intl.NumberFormat('ar-EG').format(site.findingsCount ?? 0)} نتائج مفتوحة
                                    </span>
                                    {site.nextScanAt ? (
                                        <span className="tiny muted">الفحص الجاي: {formatDate(site.nextScanAt)}</span>
                                    ) : null}
                                </div>
                            </div>

                            <div className="row" style={{ marginTop: 14, gap: 8 }}>
                                {site.status === 'verified' ? (
                                    <>
                                        <form action={runScan} style={{ flex: 1, display: 'flex' }}>
                                            <input type="hidden" name="siteId" value={site.id} />
                                            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                                                افحص الآن
                                            </button>
                                        </form>
                                        {site.lastScanAt ? (
                                            <Link
                                                href={`/scans/${site.id}`}
                                                className="btn btn-ghost"
                                                style={{ flex: 1 }}
                                            >
                                                التقرير
                                            </Link>
                                        ) : null}
                                    </>
                                ) : (
                                    <Link
                                        href={`/sites/new?site=${site.id}`}
                                        className="btn btn-primary"
                                        style={{ flex: 1 }}
                                    >
                                        أكمل التحقق
                                    </Link>
                                )}
                            </div>
                        </article>
                    ))}

                    <Link
                        href="/sites/new"
                        className="card"
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            borderStyle: 'dashed',
                            boxShadow: 'none',
                            minHeight: 190,
                            color: 'var(--muted)',
                        }}
                    >
                        <span className="feature-icon">
                            <IconPlus size={20} />
                        </span>
                        <span style={{ fontWeight: 600, color: 'var(--forest)' }}>ضيف موقع جديد</span>
                        <span className="tiny muted">ابدأ بإثبات الملكية</span>
                    </Link>
                </div>
            )}
        </Shell>
    );
}
