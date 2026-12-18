import type { ScanResult } from './scanner/types';

/** مقارنة فحص بآخر فحص: نطلّع تنبيه واحد بس، والأهم الأول (ثغرة حرجة جديدة قبل نزول الدرجة). */
export type ScanNotification = {
    kind: 'score_drop' | 'new_critical';
    payload: Record<string, unknown>;
};

export function notificationForScan(previous: ScanResult | undefined, next: ScanResult): ScanNotification | null {
    if (!previous) return null;

    const oldCritical = new Set(
        previous.findings.filter((finding) => finding.severity === 'critical').map((finding) => finding.code),
    );
    const newCritical = [
        ...new Set(
            next.findings
                .filter((finding) => finding.severity === 'critical' && !oldCritical.has(finding.code))
                .map((finding) => finding.code),
        ),
    ];
    if (newCritical.length > 0) {
        return { kind: 'new_critical', payload: { codes: newCritical } };
    }

    if (previous.score !== null && next.score !== null && next.score < previous.score) {
        return { kind: 'score_drop', payload: { from: previous.score, to: next.score } };
    }

    return null;
}
