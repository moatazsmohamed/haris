import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { formatDate, severityCounts } from '@/lib/demo';
import { listSites } from '@/lib/store';
import { runScan } from '@/app/actions/scan';
import { SEVERITY_LABELS } from '@/lib/scanner/types';
import { IconAlert, IconCheckCircle, IconClock, IconPlus, IconShield } from '@/components/icons';

export const metadata = { title: 'لوحة التحكم — حارس' };

const SEVERITIES = ['critical', 'high', 'medium'] as const;

export default function DashboardPage() {
    const demoSites = listSites();
    const verified = demoSites.filter((site) => site.status === 'verified');
    const average = verified.length
        ? Math.round(verified.reduce((sum, site) => sum + (site.score ?? 0), 0) / verified.length)
        : 0;
    const critical = demoSites.reduce(
        (sum, site) => sum + (severityCounts(site.scan.findings).critical ?? 0),
        0,
    );

    return (
        <Shell
            title="لوحة التحكم"
            subtitle="مواقعك وحالتها في نظرة واحدة"
            action={
                <Link href="/sites/new" className="btn btn-primary">
                    <IconPlus size={17} />
                    إضافة موقع
                </Link>
            }
        >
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
                            {verified.length} <span className="small muted">من {demoSites.length}</span>
                        </p>
                    </div>
                </div>
                <div className="card">
                    <span className="stat-icon" style={{ background: '#fdeceb', color: 'var(--sev-critical)' }}>
                        <IconAlert size={20} />
                    </span>
                    <div>
                        <p className="tiny muted">ثغرات حرجة</p>
                        <p
                            className="stat-value"
                            style={{ color: critical ? 'var(--sev-critical)' : 'var(--forest)' }}
                        >
                            {critical}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-2">
                {demoSites.map((site) => {
                    const counts = severityCounts(site.scan.findings);
                    const top = SEVERITIES.filter((severity) => (counts[severity] ?? 0) > 0);
                    return (
                        <article key={site.id} className="card card-hover">
                            <div className="row-between" style={{ alignItems: 'center' }}>
                                <h3 className="hostname" style={{ margin: 0 }}>
                                    {site.hostname}
                                </h3>
                                {site.status === 'verified' ? (
                                    <span className="badge badge-teal">الملكية متأكدة</span>
                                ) : (
                                    <span className="badge badge-neutral">مستني إثبات الملكية</span>
                                )}
                            </div>

                            <div className="row" style={{ gap: 16, marginTop: 14, alignItems: 'center' }}>
                                {site.status === 'verified' ? (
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
                                        {new Intl.NumberFormat('ar-EG').format(site.scan.findings.length)} نتائج
                                        مفتوحة
                                    </span>
                                    <span className="row" style={{ gap: 6 }}>
                                        {top.length ? (
                                            top.map((severity) => (
                                                <span key={severity} className={`badge badge-${severity}`}>
                                                    <span className="severity-dot" />
                                                    {SEVERITY_LABELS[severity]} {counts[severity]}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="badge badge-teal">مفيش نتائج</span>
                                        )}
                                    </span>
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
                                        <Link
                                            href={`/scans/${site.id}`}
                                            className="btn btn-ghost"
                                            style={{ flex: 1 }}
                                        >
                                            التقرير
                                        </Link>
                                    </>
                                ) : (
                                    <Link href="/sites/new" className="btn btn-primary" style={{ flex: 1 }}>
                                        أكمل التحقق
                                    </Link>
                                )}
                            </div>
                        </article>
                    );
                })}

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

            <div className="callout" style={{ marginTop: '1.25rem', display: 'flex', gap: 10 }}>
                <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                <div>
                    <p style={{ fontWeight: 600 }}>دي بيانات تجريبية</p>
                    <p className="small muted">
                        الشاشات متوصلة بملف بيانات وهمي بنفس شكل نتيجة المحرك. لما قاعدة البيانات تدخل،
                        الاستبدال بيبقى في مكان واحد.
                    </p>
                </div>
            </div>
        </Shell>
    );
}
