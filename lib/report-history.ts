import { CATEGORY_LABELS, type Category, type CategoryScore, type Grade, type ScanResult } from './scanner/types';

export type StoredReport = { id: string; result: ScanResult };
export type StoredReportSummary = {
    id: string;
    status: 'succeeded' | 'partial';
    finishedAt: string;
    score: number | null;
    grade: Grade | null;
};

export function isReportId(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function reportLimit(value = 24): number {
    if (!Number.isFinite(value)) return 24;
    return Math.min(50, Math.max(1, Math.trunc(value)));
}

export function reportSummaries(reports: StoredReport[], limit = 24): StoredReportSummary[] {
    return reports.filter(({ result }) => result.status !== 'failed' && !!result.finishedAt)
        .slice().reverse().sort((a, b) => b.result.finishedAt.localeCompare(a.result.finishedAt))
        .slice(0, reportLimit(limit))
        .map(({ id, result }) => ({
            id, status: result.status === 'partial' ? 'partial' : 'succeeded',
            finishedAt: result.finishedAt, score: result.score, grade: result.grade,
        }));
}

export type CategoryDifference = {
    category: Category;
    before: number | null;
    after: number | null;
    max: number | null;
    delta: number | null;
};

export type ObservedFinding = { code: string; category: Category; title: string };

export type ReportComparison = {
    scoreDelta: number | null;
    categories: CategoryDifference[];
    newlyObserved: ObservedFinding[];
    noLongerObserved: ObservedFinding[];
};

function measured(category: CategoryScore | undefined): category is CategoryScore {
    return !!category && category.status !== 'error' && category.status !== 'skipped' && category.max > 0;
}

/** Compare only stored measurements from the same site, never issue a new request.
 * Missing measurements are unknown rather than fixes or zeroes.
 */
export function compareReports(previous: ScanResult, current: ScanResult): ReportComparison {
    if (previous.host !== current.host) throw new Error('Reports must belong to the same hostname.');
    const comparable = new Set<Category>();
    const categories = (Object.keys(CATEGORY_LABELS) as Category[]).map((category): CategoryDifference => {
        const before = previous.categories.find((item) => item.category === category);
        const after = current.categories.find((item) => item.category === category);
        const compatible = measured(before) && measured(after) && before.max === after.max;
        if (compatible) comparable.add(category);
        return {
            category,
            before: measured(before) ? before.awarded : null,
            after: measured(after) ? after.awarded : null,
            max: compatible ? before.max : null,
            delta: compatible ? after.awarded - before.awarded : null,
        };
    });
    const findingMap = (result: ScanResult) => new Map(
        result.findings.filter((finding) => comparable.has(finding.category))
            .map(({ category, code, title }) => [`${category}:${code}`, { category, code, title }]),
    );
    const old = findingMap(previous);
    const latest = findingMap(current);
    const previousMeasured = previous.categories.filter(measured).length;
    const currentMeasured = current.categories.filter(measured).length;
    const sameCoverage = comparable.size > 0 && comparable.size === previousMeasured && comparable.size === currentMeasured;
    return {
        scoreDelta: !previous.provisional && !current.provisional && sameCoverage
            && previous.score !== null && current.score !== null ? current.score - previous.score : null,
        categories,
        newlyObserved: [...latest].filter(([key]) => !old.has(key)).map(([, value]) => value),
        noLongerObserved: [...old].filter(([key]) => !latest.has(key)).map(([, value]) => value),
    };
}
