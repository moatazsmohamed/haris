import Link from 'next/link';
import { CATEGORY_LABELS } from '@/lib/scanner/types';
import type { ReportComparison, StoredReportSummary } from '@/lib/report-history';

/** Stable and unambiguous for multiple reports on the same day. */
export function formatReportTime(iso: string): string {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) return '—';
    return new Intl.DateTimeFormat('ar-EG', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
    }).format(date) + ' UTC';
}

const reportLink = (siteId: string, reportId: string) =>
    `/scans/${encodeURIComponent(siteId)}?report=${encodeURIComponent(reportId)}`;

export function ReportTimeline({
    siteId, reports, selectedId,
}: { siteId: string; reports: StoredReportSummary[]; selectedId?: string }) {
    return (
        <section className="card no-print" aria-label="سجل التقارير المحفوظة" style={{ marginBottom: '1rem' }}>
            <div className="row-between" style={{ marginBottom: 8 }}>
                <h2 className="h3">سجل التقارير المحفوظة</h2>
                <span className="badge badge-neutral">{reports.length}</span>
            </div>
            {reports.length === 0 ? (
                <p className="small muted">بعد أول فحص محفوظ، هتقدر ترجع للتقرير هنا من غير إعادة الفحص.</p>
            ) : (
                <>
                    <p className="small muted">آخر {reports.length} تقرير محفوظ، الأحدث أولًا. افتح أي تقرير للرجوع لقياساته ونتائجه الأصلية.</p>
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th scope="col">وقت الفحص (UTC)</th>
                                    <th scope="col">الدرجة</th>
                                    <th scope="col">الحالة</th>
                                    <th scope="col">التقرير</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reports.map((report, index) => (
                                    <tr key={report.id}>
                                        <td>{formatReportTime(report.finishedAt)} {index === 0 && <span className="badge badge-neutral">الأحدث</span>}</td>
                                        <td className="num">{report.score === null ? '—' : report.score} {report.grade ?? ''}</td>
                                        <td>{report.status === 'partial' ? 'قياس جزئي' : 'مكتمل'}</td>
                                        <td>
                                            <Link
                                                href={reportLink(siteId, report.id)}
                                                aria-current={report.id === selectedId ? 'page' : undefined}
                                                aria-label={`افتح تقرير ${formatReportTime(report.finishedAt)}`}
                                                className="btn btn-ghost btn-sm"
                                            >
                                                {report.id === selectedId ? 'التقرير الحالي' : 'افتح'}
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </section>
    );
}

export function ReportComparisonCard({
    comparison, previousAt,
}: { comparison: ReportComparison; previousAt: string }) {
    const signed = (n: number | null) => n === null ? 'غير قابل للمقارنة' : `${n > 0 ? '+' : ''}${n}`;
    return (
        <section className="card" aria-label="مقارنة بالتقرير السابق" style={{ marginBottom: '1rem' }}>
            <h2 className="h3">مقارنة بالتقرير السابق</h2>
            <p className="small muted" style={{ marginBottom: 12 }}>
                مقارنة مع {formatReportTime(previousAt)}. المقارنة من القياسات المحفوظة، مش فحص جديد.
            </p>
            <p style={{ fontWeight: 600, marginBottom: 12 }}>
                فرق الدرجة: <span className="num">{signed(comparison.scoreDelta)}</span>
            </p>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                        <tr><th scope="col">الفئة</th><th scope="col">السابق</th><th scope="col">الحالي</th><th scope="col">الفرق</th></tr>
                    </thead>
                    <tbody>
                        {comparison.categories.map((category) => (
                            <tr key={category.category}>
                                <th scope="row">{CATEGORY_LABELS[category.category]}</th>
                                <td className="num">{category.before ?? '—'}</td>
                                <td className="num">{category.after ?? '—'}</td>
                                <td className="num">{signed(category.delta)}{category.max === null ? '' : ` / ${category.max}`}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>
                علامة «—» معناها الفئة ما اتقاستش؛ مش صفر. بنقارن الفئات بنفس وزن القياس فقط.
                فرق الدرجة الكلية بيظهر لما التغطية متوافقة والدرجات مش مبدئية.
            </p>
            <div className="grid grid-2" style={{ marginTop: 14 }}>
                <div>
                    <h3 className="h3">نتائج ظهرت في القياس الحالي ({comparison.newlyObserved.length})</h3>
                    {comparison.newlyObserved.length ? (
                        <ul>{comparison.newlyObserved.map((item) => <li key={`${item.category}:${item.code}`}>{item.title}</li>)}</ul>
                    ) : <p className="small muted">مفيش نتائج جديدة في الفئات القابلة للمقارنة.</p>}
                </div>
                <div>
                    <h3 className="h3">نتائج لم تظهر في القياس الحالي ({comparison.noLongerObserved.length})</h3>
                    {comparison.noLongerObserved.length ? (
                        <ul>{comparison.noLongerObserved.map((item) => <li key={`${item.category}:${item.code}`}>{item.title}</li>)}</ul>
                    ) : <p className="small muted">مفيش نتائج اختفت من الفئات القابلة للمقارنة.</p>}
                </div>
            </div>
            <p className="callout small" style={{ marginTop: 12 }}>
                اختفاء نتيجة من القياس الحالي مش دليل قاطع إن المشكلة اتصلحت. راجع حالة الفئة والدليل، والنتائج تخص الفحص السطحي فقط.
            </p>
        </section>
    );
}
