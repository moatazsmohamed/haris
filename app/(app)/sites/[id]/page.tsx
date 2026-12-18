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
import { RULES_BY_CODE } from '@/lib/scanner/rules';
import { IconAlert, IconClock, IconRefresh, IconShield } from '@/components/icons';

export default async function SitePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const site = getSite(id);
    if (!site) notFound();
    const lastError = getSiteError(id);
    const verified = site.status === 'verified';
    const capRule = site.scan.cappedBy ? RULES_BY_CODE[site.scan.cappedBy] : undefined;
    const scores = site.history.map((point) => point.score);
    const best = scores.length ? Math.max(...scores) : 0;
    const worst = scores.length ? Math.min(...scores) : 0;
    const delta = scores.length ? scores[scores.length - 1] - scores[0] : 0;

    return (
        <Shell
            title={<span className="hostname">{site.hostname}</span>}
            subtitle={verified ? 'الملكية متأكدة · الفحص جاهز' : 'مستني إثبات الملكية'}
            action={
                verified ? (
                    <div className="row" style={{ gap: 8 }}>
                        <form action={runScan} style={{ display: 'flex' }}>
                            <input type="hidden" name="siteId" value={site.id} />
                            <button type="submit" className="btn btn-primary">
                                <IconRefresh size={16} />
                                افحص الآن
                            </button>
                        </form>
                        <Link href={`/scans/${site.id}`} className="btn btn-ghost">
                            التقرير
                        </Link>
                    </div>
                ) : (
                    <Link href="/sites/new" className="btn btn-primary">
                        أكمل التحقق
                    </Link>
                )
            }
        >
            {!verified ? (
                <p className="callout" style={{ marginBottom: '1rem', display: 'flex', gap: 10 }}>
                    <IconShield size={18} style={{ flex: 'none', marginTop: 3 }} />
                    <span>
                        الملكية لسه مش متأكدة، ومفيش فحص قبل التحقق. كمّل الخطوات من صفحة{' '}
                        <Link href="/sites/new">إضافة موقع</Link>.
                    </span>
                </p>
            ) : null}

            {lastError ? (
                <p className="callout callout-warn" style={{ marginBottom: '1rem', display: 'flex', gap: 10 }}>
                    <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                    <span>
                        آخر محاولة فحص ما نجحتش: {lastError}. السبب الأغلب إن الموقع مش رادّ، أو إن التحقق من
                        الملكية محتاج يتأكد تاني.
                    </span>
                </p>
            ) : null}

            <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="row" style={{ gap: 20, alignItems: 'center' }}>
                    <ScoreRing score={site.score} grade={site.grade} />
                    <div className="stack" style={{ gap: 6, flex: 1, minWidth: 200 }}>
                        <p style={{ fontWeight: 600 }}>
                            {site.grade ? `${site.grade} · ${GRADE_LABELS[site.grade]}` : 'مفيش تقييم لسه'}
                        </p>
                        <p className="small muted row" style={{ gap: 6 }}>
                            <IconClock size={14} /> آخر فحص: {formatDate(site.lastScanAt)}
                        </p>
                        <p className="small muted row" style={{ gap: 6 }}>
                            <IconRefresh size={14} /> الفحص الجاي: {formatDate(site.nextScanAt)}
                        </p>
                        {capRule ? (
                            <p className="small" style={{ color: 'var(--sev-high)' }}>
                                الدرجة اتقصّت بسبب: {capRule.title}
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
                    <div className="row-between" style={{ marginBottom: 10 }}>
                        <h3>تاريخ الدرجات</h3>
                        <span className="badge badge-neutral">{site.history.length} فحوصات</span>
                    </div>
                    {site.history.length ? (
                        <>
                            <div className="spark" aria-label="تاريخ الدرجات">
                                {site.history.map((point, index) => (
                                    <div
                                        key={point.at}
                                        className="spark-col"
                                        title={`${formatDate(point.at)} · ${point.score}`}
                                    >
                                        <span className="spark-score">{point.score}</span>
                                        <span
                                            className="spark-bar"
                                            style={{ height: `${Math.max(8, point.score)}%` }}
                                            role="img"
                                            aria-label={`${formatDate(point.at)}: ${point.score}`}
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="row-between tiny muted" style={{ marginTop: 8 }}>
                                <span>{formatDate(site.history[0]?.at ?? '')}</span>
                                <span>{formatDate(site.history[site.history.length - 1]?.at ?? '')}</span>
                            </div>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                    gap: 8,
                                    marginTop: 14,
                                    paddingTop: 12,
                                    borderTop: '1px solid var(--hairline)',
                                }}
                            >
                                <div>
                                    <p className="tiny muted">أفضل درجة</p>
                                    <p className="num" style={{ fontWeight: 600 }}>
                                        {best}
                                    </p>
                                </div>
                                <div>
                                    <p className="tiny muted">أقل درجة</p>
                                    <p className="num" style={{ fontWeight: 600 }}>
                                        {worst}
                                    </p>
                                </div>
                                <div>
                                    <p className="tiny muted">التغيير</p>
                                    <p
                                        className="num"
                                        style={{
                                            fontWeight: 600,
                                            color: delta >= 0 ? 'var(--grade-a)' : 'var(--grade-f)',
                                        }}
                                    >
                                        {delta >= 0 ? '+' : ''}
                                        {delta}
                                    </p>
                                </div>
                            </div>
                        </>
                    ) : (
                        <p className="small muted">مفيش فحوصات محفوظة لسه.</p>
                    )}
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
