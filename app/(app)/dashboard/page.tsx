import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { formatDate, severityCounts } from '@/lib/demo';
import { listSites } from '@/lib/store';
import { runScan } from '@/app/actions/scan';

export const metadata = { title: 'لوحة التحكم — حارس' };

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
                    إضافة موقع
                </Link>
            }
        >
            <div className="stats">
                <div className="card">
                    <p className="tiny muted">متوسط الدرجة</p>
                    <p className="stat-value">{average}</p>
                </div>
                <div className="card">
                    <p className="tiny muted">مواقع متحققة</p>
                    <p className="stat-value">
                        {verified.length} من {demoSites.length}
                    </p>
                </div>
                <div className="card">
                    <p className="tiny muted">ثغرات حرجة</p>
                    <p className="stat-value" style={{ color: critical ? 'var(--sev-critical)' : 'var(--forest)' }}>
                        {critical}
                    </p>
                </div>
            </div>

            <div className="grid grid-2">
                {demoSites.map((site) => (
                    <article key={site.id} className="card">
                        <div className="row-between" style={{ alignItems: 'center' }}>
                            <h3 className="hostname" style={{ margin: 0 }}>
                                {site.hostname}
                            </h3>
                            {site.status === 'verified' ? (
                                <span className="badge badge-teal">متأكد الملكية</span>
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
                            <div className="stack" style={{ gap: 2, flex: 1, minWidth: 130 }}>
                                <span className="small muted">
                                    آخر فحص: {site.lastScanAt ? formatDate(site.lastScanAt) : 'لسه ما اتعملش'}
                                </span>
                                <span className="small muted">
                                    {new Intl.NumberFormat('ar-EG').format(site.scan.findings.length)} نتائج مفتوحة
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
                                    <Link href={`/scans/${site.id}`} className="btn btn-ghost" style={{ flex: 1 }}>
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
                ))}
            </div>

            <div className="empty" style={{ marginTop: '1.25rem' }}>
                <p style={{ fontWeight: 600, marginBottom: 4 }}>دي بيانات تجريبية</p>
                <p className="muted small">
                    الشاشات متوصلة بملف بيانات وهمي بنفس شكل نتيجة المحرك. لما قاعدة البيانات تدخل، الاستبدال
                    بيبقى في مكان واحد.
                </p>
            </div>
        </Shell>
    );
}
