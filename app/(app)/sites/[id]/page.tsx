import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { CategoryBars } from '@/components/CategoryBars';
import { FindingsList } from '@/components/FindingsList';
import { ReportTimeline } from '@/components/ReportHistory';
import { formatDate } from '@/lib/demo';
import { getRepo } from '@/lib/repo-provider';
import { requireUser } from '@/lib/session';
import { runScan } from '@/app/actions/scan';
import { GRADE_LABELS } from '@/lib/scanner/score';
import { RULES_BY_CODE } from '@/lib/scanner/rules';
import { IconAlert, IconClock, IconRefresh, IconShield } from '@/components/icons';

const SCAN_ERRORS: Record<string, string> = {
    SITE_NOT_VERIFIED: 'الموقع لسه مش متحقق، ومفيش فحص قبل التحقق.',
    RATE_LIMITED: 'محاولات فحص كتير في وقت قصير. استنى شوية وجرب تاني.',
    DNS_NOT_RESOLVED: 'النطاق مش بيحل. اتأكد إنه شغال.',
    PRIVATE_ADDRESS: 'النطاق بيشاور على عنوان داخلي، والفحص اترفض.',
    TLS_UNREACHABLE: 'مقدرناش نتصل بالموقع على HTTPS.',
    SCAN_FAILED: 'الفحص ماقدرش يكمل. جرب تاني بعد شوية.',
};

export default async function SitePage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ scanError?: string }>;
}) {
    const user = await requireUser();
    const { id } = await params;
    const { scanError } = await searchParams;

    const repo = await getRepo();
    const site = await repo.getSite(user.id, id);
    if (!site) notFound();

    const scan = await repo.getLatestScan(user.id, id);
    const [history, reports] = await Promise.all([repo.listScanHistory(user.id, id), repo.listStoredReports(user.id, id)]);
    const verified = site.status === 'verified';
    const capRule = scan?.cappedBy ? RULES_BY_CODE[scan.cappedBy] : undefined;

    const scores = history.map((point) => point.score);
    const best = scores.length ? Math.max(...scores) : 0;
    const worst = scores.length ? Math.min(...scores) : 0;
    const delta = scores.length ? scores[scores.length - 1] - scores[0] : 0;

    return (
        <Shell
            title={<span className="hostname">{site.hostname}</span>}
            subtitle={verified ? 'الملكية متأكدة · الفحص جاهز' : 'مستني إثبات الملكية'}
            user={user}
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
                        {site.lastScanAt ? (
                            <Link href={`/scans/${site.id}`} className="btn btn-ghost">
                                التقرير
                            </Link>
                        ) : null}
                    </div>
                ) : (
                    <Link href={`/sites/new?site=${site.id}`} className="btn btn-primary">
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
                        <Link href={`/sites/new?site=${site.id}`}>إثبات الملكية</Link>.
                    </span>
                </p>
            ) : null}

            {scanError ? (
                <p className="callout callout-warn" style={{ marginBottom: '1rem', display: 'flex', gap: 10 }}>
                    <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                    <span>
                        آخر محاولة فحص ما نجحتش: {SCAN_ERRORS[scanError] ?? 'سبب غير معروف.'}{' '}
                        <span className="num tiny muted">({scanError})</span>
                    </span>
                </p>
            ) : null}

            {scan ? (
                <div className="card" style={{ marginBottom: '1rem' }}>
                    <div className="row" style={{ gap: 20, alignItems: 'center' }}>
                        <ScoreRing score={scan.score} grade={scan.grade} />
                        <div className="stack" style={{ gap: 6, flex: 1, minWidth: 200 }}>
                            <p style={{ fontWeight: 600 }}>
                                {scan.grade ? `${scan.grade} · ${GRADE_LABELS[scan.grade]}` : 'مفيش تقييم لسه'}
                            </p>
                            <p className="small muted row" style={{ gap: 6 }}>
                                <IconClock size={14} /> آخر فحص: {formatDate(scan.finishedAt)}
                            </p>
                            {site.nextScanAt ? (
                                <p className="small muted row" style={{ gap: 6 }}>
                                    <IconRefresh size={14} /> الفحص الجاي: {formatDate(site.nextScanAt)}
                                </p>
                            ) : null}
                            {capRule ? (
                                <p className="small" style={{ color: 'var(--sev-high)' }}>
                                    الدرجة اتقصّت بسبب: {capRule.title}
                                </p>
                            ) : null}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="empty" style={{ marginBottom: '1rem' }}>
                    <p style={{ fontWeight: 600, marginBottom: 4 }}>لسه مفيش فحص محفوظ</p>
                    <p className="muted small">
                        {verified
                            ? 'دوس «افحص الآن» عشان نشغّل المحرك ونطلع التقرير.'
                            : 'بعد إثبات الملكية، أول فحص بيتشغّل من هنا.'}
                    </p>
                </div>
            )}

            <div className="grid grid-2">
                <div className="card">
                    <h2 className="h3" style={{ marginBottom: 14 }}>تفصيل الفئات</h2>
                    {scan ? (
                        <CategoryBars categories={scan.categories} />
                    ) : (
                        <p className="small muted">مفيش فئات مقاسة لسه.</p>
                    )}
                </div>

                <div className="card">
                    <div className="row-between" style={{ marginBottom: 10 }}>
                        <h2 className="h3">تاريخ الدرجات</h2>
                        <span className="badge badge-neutral">{history.length} فحوصات</span>
                    </div>
                    {history.length ? (
                        <>
                            <div className="spark" aria-label="تاريخ الدرجات">
                                {history.map((point) => (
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
                                <span>{formatDate(history[0]?.at ?? '')}</span>
                                <span>{formatDate(history[history.length - 1]?.at ?? '')}</span>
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

            <div style={{ marginTop: '1rem' }}>
                <ReportTimeline siteId={site.id} reports={reports} />
            </div>

            <div className="card" style={{ marginTop: '1rem' }}>
                <div className="row-between" style={{ marginBottom: 6 }}>
                    <h2 className="h3">النتائج</h2>
                    <span className="badge badge-neutral num">{scan?.findings.length ?? 0}</span>
                </div>
                {scan ? (
                    <FindingsList findings={scan.findings} />
                ) : (
                    <p className="small muted">النتائج بتظهر بعد أول فحص.</p>
                )}
            </div>
        </Shell>
    );
}
