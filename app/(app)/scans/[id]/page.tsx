import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { ScoreRing } from '@/components/ScoreRing';
import { CategoryBars } from '@/components/CategoryBars';
import { FindingsList } from '@/components/FindingsList';
import { formatDate } from '@/lib/demo';
import { getSite } from '@/lib/store';
import { GRADE_LABELS } from '@/lib/scanner/score';

export default async function ScanReportPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const site = getSite(id);
    if (!site) notFound();

    const scan = site.scan;

    return (
        <Shell
            title={<>تقرير <span className="hostname">{site.hostname}</span></>}
            subtitle={`فحص ${formatDate(scan.finishedAt)} · ${new Intl.NumberFormat('ar-EG').format(scan.requestCount)} طلبات · ${new Intl.NumberFormat('ar-EG').format(Math.round(scan.durationMs / 1000))} ثانية`}
            action={
                <Link href={`/sites/${site.id}`} className="btn btn-ghost">
                    صفحة الموقع
                </Link>
            }
        >
            <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="row" style={{ gap: 24, alignItems: 'center' }}>
                    <ScoreRing score={scan.score} grade={scan.grade} size={148} />
                    <div className="stack" style={{ gap: 8, flex: 1, minWidth: 200 }}>
                        <h2 style={{ fontSize: '1.25rem' }}>
                            {scan.grade ? `${scan.grade} · ${GRADE_LABELS[scan.grade]}` : 'مفيش تقييم'}
                        </h2>
                        <p className="small muted">
                            الدرجة من ١٠٠ على خمس فئات. النتيجة دي بتقيس إعدادات ظاهرة من بره، ومش بديل لاختبار
                            اختراق ولا لمراجعة كود.
                        </p>
                        {scan.provisional ? (
                            <span className="badge badge-medium">درجة مبدئية: أقل من أربع فئات اتقاست</span>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '1rem' }}>
                <h3 style={{ marginBottom: 14 }}>الفئات</h3>
                <CategoryBars categories={scan.categories} />
                <hr className="divider" />
                <p className="tiny muted">
                    اللي مقاس في الفحص ده: الشهادة، الهيدرز، الكوكيز، الإصدارات، والبريد. اللي مش مقاس:
                    البورتات، المسارات المخفية، والحقن.
                </p>
            </div>

            <div className="card">
                <div className="row-between" style={{ marginBottom: 6 }}>
                    <h3>النتائج</h3>
                    <span className="badge badge-neutral num">{scan.findings.length}</span>
                </div>
                <FindingsList findings={scan.findings} />
            </div>
        </Shell>
    );
}
