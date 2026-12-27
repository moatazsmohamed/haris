import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { CategoryBars } from '@/components/CategoryBars';
import { FindingsList } from '@/components/FindingsList';
import { ReportComparisonCard, ReportTimeline, formatReportTime } from '@/components/ReportHistory';
import { compareReports, isReportId } from '@/lib/report-history';
import { PrintButton } from '@/components/PrintButton';
import { BrandLockup } from '@/components/Brand';
import { formatDate, severityCounts } from '@/lib/demo';
import { getDemoSite } from '@/lib/demo';
import { getRepo } from '@/lib/repo-provider';
import { requireUser } from '@/lib/session';
import { runScan } from '@/app/actions/scan';
import { GRADE_LABELS } from '@/lib/scanner/score';
import { RULES_BY_CODE } from '@/lib/scanner/rules';
import { SEVERITY_LABELS, SEVERITY_ORDER, type ScanResult } from '@/lib/scanner/types';
import { IconAlert, IconClock, IconFileText, IconRefresh } from '@/components/icons';

function ScoreCard({ scan }: { scan: ScanResult }) {
    const counts = severityCounts(scan.findings);
    const severities = SEVERITY_ORDER.filter((severity) => (counts[severity] ?? 0) > 0);
    const capRule = scan.cappedBy ? RULES_BY_CODE[scan.cappedBy] : undefined;

    return (
        <div className="card" style={{ marginBottom: '1rem' }}>
            <div className="report-hero">
                <ScoreRing score={scan.score} grade={scan.grade} size={148} />
                <div className="stack" style={{ gap: 8, flex: 1, minWidth: 220 }}>
                    <div className="row" style={{ gap: 8 }}>
                        <h2 style={{ fontSize: '1.25rem' }}>
                            {scan.grade ? `${scan.grade} · ${GRADE_LABELS[scan.grade]}` : 'مفيش تقييم'}
                        </h2>
                        {scan.provisional ? <span className="badge badge-medium">درجة مبدئية</span> : null}
                    </div>
                    <p className="small muted">
                        الدرجة من ١٠٠ على خمس فئات. النتيجة دي بتقيس إعدادات ظاهرة من بره، ومش بديل لاختبار
                        اختراق ولا لمراجعة كود.
                    </p>
                    <div className="meta-list">
                        <span>
                            <IconClock size={14} /> {formatDate(scan.finishedAt)}
                        </span>
                        <span>
                            <IconRefresh size={14} /> {scan.requestCount} طلبات
                        </span>
                        <span>
                            <IconFileText size={14} /> {Math.round(scan.durationMs / 1000)} ثانية
                        </span>
                    </div>
                    {severities.length ? (
                        <div className="summary-chips" aria-label="ملخص النتائج">
                            {severities.map((severity) => (
                                <span key={severity} className={`badge badge-${severity}`}>
                                    <span className="severity-dot" />
                                    {SEVERITY_LABELS[severity]} · {counts[severity]}
                                </span>
                            ))}
                        </div>
                    ) : null}
                </div>
            </div>

            {capRule ? (
                <div className="callout callout-warn" style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                    <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                    <div>
                        <p style={{ fontWeight: 600 }}>الدرجة اتقصّت بسبب: {capRule.title}</p>
                        <p className="small muted">
                            السقف بيمنع درجة عالية على موقع فيه مشكلة كبيرة، وأشد سقف هو اللي بيتطبق.
                        </p>
                    </div>
                </div>
            ) : null}
            {scan.provisional ? (
                <p className="callout callout-warn" style={{ marginTop: 12 }}>
                    أقل من أربع فئات اتقاست، فدرجة التقييم مبدئية.
                </p>
            ) : null}
        </div>
    );
}

function CategoriesCard({ scan }: { scan: ScanResult }) {
    return (
        <div className="card" style={{ marginBottom: '1rem' }}>
            <h2 className="h3" style={{ marginBottom: 14 }}>الفئات</h2>
            <CategoryBars categories={scan.categories} />
            <hr className="divider" />
            <p className="tiny muted">
                اللي مقاس في الفحص ده: الشهادة، الهيدرز، الكوكيز، الإصدارات، والبريد. اللي مش مقاس: البورتات،
                المسارات المخفية، والحقن.
            </p>
        </div>
    );
}

function FindingsCard({ scan }: { scan: ScanResult }) {
    return (
        <div className="card">
            <div className="row-between" style={{ marginBottom: 6 }}>
                <h2 className="h3">النتائج</h2>
                <span className="badge badge-neutral num">{scan.findings.length}</span>
            </div>
            <FindingsList findings={scan.findings} />
        </div>
    );
}

function PrintHeader({ hostname, scan }: { hostname: string; scan: ScanResult }) {
    return (
        <div className="print-only" style={{ marginBottom: 18 }}>
            <div className="row-between">
                <BrandLockup size={28} />
                <span className="tiny muted">haris.app</span>
            </div>
            <p className="small muted" style={{ marginTop: 6 }}>
                تقرير فحص <span className="hostname">{hostname}</span> · {formatReportTime(scan.finishedAt)}
            </p>
        </div>
    );
}

export default async function ScanReportPage({ params, searchParams }: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ report?: string | string[] }>;
}) {
    const { id } = await params;

    // تقارير تجريبية عامة للعرض قبل تسجيل الدخول (بيانات وهمية، مش مواقع مستخدمين).
    const demo = getDemoSite(id);
    if (demo) {
        return (
            <Shell
                title={
                    <>
                        تقرير <span className="hostname">{demo.hostname}</span>
                    </>
                }
                subtitle={`تقرير تجريبي · فحص ${formatDate(demo.scan.finishedAt)}`}
                action={
                    <div className="row" style={{ gap: 8 }}>
                        <PrintButton />
                        <Link href="/dashboard" className="btn btn-ghost">
                            لوحة التحكم
                        </Link>
                    </div>
                }
            >
                <ScoreCard scan={demo.scan} />
                <CategoriesCard scan={demo.scan} />
                <FindingsCard scan={demo.scan} />
            </Shell>
        );
    }

    const user = await requireUser();
    const repo = await getRepo();
    const site = await repo.getSite(user.id, id);
    if (!site) notFound();

    const { report: requestedReport } = await searchParams;
    if (requestedReport !== undefined && (typeof requestedReport !== 'string' || !isReportId(requestedReport))) notFound();
    const reports = await repo.listStoredReports(user.id, id);
    const selectedId = requestedReport ?? reports[0]?.id;
    const selected = selectedId ? await repo.getStoredReport(user.id, id, selectedId) : undefined;
    if (selectedId && !selected) notFound();
    const scan = selected?.result ?? await repo.getLatestScan(user.id, id);
    const selectedIndex = reports.findIndex((report) => report.id === selected?.id);
    const previous = selectedIndex >= 0 && reports[selectedIndex + 1]
        ? await repo.getStoredReport(user.id, id, reports[selectedIndex + 1].id)
        : undefined;
    const comparison = previous && scan ? compareReports(previous.result, scan) : undefined;

    if (!scan) {
        return (
            <Shell
                title={
                    <>
                        تقرير <span className="hostname">{site.hostname}</span>
                    </>
                }
                subtitle="لسه مفيش فحص محفوظ"
                user={user}
                action={
                    site.status === 'verified' ? (
                        <form action={runScan} style={{ display: 'flex' }}>
                            <input type="hidden" name="siteId" value={site.id} />
                            <button type="submit" className="btn btn-primary">
                                <IconRefresh size={16} />
                                افحص الآن
                            </button>
                        </form>
                    ) : (
                        <Link href={`/sites/new?site=${site.id}`} className="btn btn-primary">
                            أكمل التحقق
                        </Link>
                    )
                }
            >
                <div className="empty">
                    <p style={{ fontWeight: 600, marginBottom: 4 }}>مفيش فحص لسه</p>
                    <p className="muted small">
                        {site.status === 'verified'
                            ? 'دوس «افحص الآن» عشان نشغّل المحرك ونطلع التقرير.'
                            : 'أثبت ملكية الموقع الأول، وبعدها الفحص بيشتغل.'}
                    </p>
                </div>
            </Shell>
        );
    }

    return (
        <Shell
            title={
                <>
                    تقرير <span className="hostname">{site.hostname}</span>
                </>
            }
            subtitle={`فحص ${formatReportTime(scan.finishedAt)} · ${new Intl.NumberFormat('ar-EG').format(scan.requestCount)} طلبات · ${new Intl.NumberFormat('ar-EG').format(Math.round(scan.durationMs / 1000))} ثانية`}
            user={user}
            action={
                <div className="row" style={{ gap: 8 }}>
                    <PrintButton />
                    <Link href={`/sites/${site.id}`} className="btn btn-ghost">
                        صفحة الموقع
                    </Link>
                </div>
            }
        >
            <PrintHeader hostname={site.hostname} scan={scan} />
            <ScoreCard scan={scan} />
            <ReportTimeline siteId={site.id} reports={reports} selectedId={selected?.id} />
            {comparison && previous ? <ReportComparisonCard comparison={comparison} previousAt={previous.result.finishedAt} /> : (
                <p className="small muted no-print" style={{ marginBottom: '1rem' }}>
                    مفيش تقرير أقدم متاح في السجل للمقارنة. المقارنة بتظهر لما يبقى عندك تقريرين محفوظين.
                </p>
            )}
            <CategoriesCard scan={scan} />
            <FindingsCard scan={scan} />
        </Shell>
    );
}
