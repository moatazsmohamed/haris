import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { CategoryBars } from '@/components/CategoryBars';
import { FindingsList } from '@/components/FindingsList';
import { formatDate } from '@/lib/demo';
import { getSite, getSiteError } from '@/lib/store';
import { runScan } from '@/app/actions/scan';
import { GRADE_LABELS } from '@/lib/scanner/score';

export default async function SitePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const site = getSite(id);
    if (!site) notFound();
    const lastError = getSiteError(id);

    return (
        <Shell
            title={<span className="hostname">{site.hostname}</span>}
            subtitle={site.status === 'verified' ? 'الملكية متأكدة · الفحص جاهز' : 'مستني إثبات الملكية'}
            action={
                <div className="row" style={{ gap: 8 }}>
                    <form action={runScan} style={{ display: 'flex' }}>
                        <input type="hidden" name="siteId" value={site.id} />
                        <button type="submit" className="btn btn-primary">
                            افحص الآن
                        </button>
                    </form>
                    <Link href={`/scans/${site.id}`} className="btn btn-ghost">
                        التقرير
                    </Link>
                </div>
            }
        >
            {lastError ? (
                <p className="callout callout-warn" style={{ marginBottom: '1rem' }}>
                    آخر محاولة فحص ما نجحتش: {lastError}. السبب الأغلب إن الموقع مش رادّ، أو إن التحقق من الملكية محتاج
                    يتأكد تاني.
                </p>
            ) : null}

            <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="row" style={{ gap: 20, alignItems: 'center' }}>
                    <ScoreRing score={site.score} grade={site.grade} />
                    <div className="stack" style={{ gap: 6, flex: 1, minWidth: 200 }}>
                        <p style={{ fontWeight: 600 }}>
                            {site.grade ? `${site.grade} · ${GRADE_LABELS[site.grade]}` : 'مفيش تقييم لسه'}
                        </p>
                        <p className="small muted">آخر فحص: {formatDate(site.lastScanAt)}</p>
                        <p className="small muted">الفحص الجاي: {formatDate(site.nextScanAt)}</p>
                        {site.scan.cappedBy ? (
                            <p className="small" style={{ color: 'var(--sev-high)' }}>
                                الدرجة اتقصّت بسبب: {site.scan.cappedBy}
                            </p>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="grid grid-2">
                <div className="card">
                    <h3 style={{ marginBottom: 14 }}>تفصيل الفئات</h3>
                    <CategoryBars categories={site.scan.categories} />
                </div>

                <div className="card">
                    <h3 style={{ marginBottom: 14 }}>تاريخ الدرجات</h3>
                    <div className="stack" style={{ gap: 8 }}>
                        {site.history.map((point) => (
                            <div key={point.at} className="row-between small">
                                <span className="muted">{formatDate(point.at)}</span>
                                <span className="row" style={{ gap: 8, flex: 1, maxWidth: 220 }}>
                                    <span className="bar" style={{ flex: 1 }}>
                                        <span style={{ width: `${point.score}%` }} />
                                    </span>
                                    <span className="num" style={{ width: 28, textAlign: 'end' }}>
                                        {point.score}
                                    </span>
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginTop: '1rem' }}>
                <div className="row-between" style={{ marginBottom: 6 }}>
                    <h3>النتائج</h3>
                    <span className="badge badge-neutral num">{site.scan.findings.length}</span>
                </div>
                <FindingsList findings={site.scan.findings} />
            </div>
        </Shell>
    );
}
