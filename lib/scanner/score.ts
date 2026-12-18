import type { CategoryScore, Finding, Grade } from './types';
import { CATEGORY_POINTS } from './rules';

export const CATEGORY_MAX: Record<string, number> = CATEGORY_POINTS;

/** سقوف بتمنع درجة عالية على موقع فيه مشكلة كبيرة */
export const CAPS: { code: string; cap: number; reason: string }[] = [
    { code: 'TLS_CERT_INVALID', cap: 39, reason: 'شهادة غير صالحة' },
    { code: 'TLS_PROTOCOL_WEAK', cap: 49, reason: 'إصدار تشفير قديم شغال' },
    { code: 'COOKIE_NOT_SECURE', cap: 59, reason: 'كوكي بدون Secure' },
    { code: 'REDIRECT_HTTPS_MISSING', cap: 74, reason: 'الموقع بيفتح على http بدون تحويل' },
];

export function gradeFor(score: number): Grade {
    if (score >= 90) return 'A';
    if (score >= 75) return 'B';
    if (score >= 60) return 'C';
    if (score >= 40) return 'D';
    return 'F';
}

export const GRADE_LABELS: Record<Grade, string> = {
    A: 'ممتاز',
    B: 'جيد',
    C: 'مقبول',
    D: 'ضعيف',
    F: 'خطر',
};

export interface ScoreOutcome {
    score: number | null;
    grade: Grade | null;
    cappedBy: string | null;
    provisional: boolean;
}

/**
 * الدرجة = نسبة النقاط اللي اتاخدت من النقاط اللي اتقاست،
 * وبعدها بيتطبق أشد سقف منطبق.
 */
export function computeScore(categories: CategoryScore[], findings: Finding[]): ScoreOutcome {
    const measured = categories.filter((item) => item.status !== 'error' && item.status !== 'skipped');
    const measuredMax = measured.reduce((sum, item) => sum + item.max, 0);

    if (measured.length === 0 || measuredMax === 0) {
        return { score: null, grade: null, cappedBy: null, provisional: true };
    }

    const awarded = measured.reduce((sum, item) => sum + item.awarded, 0);
    let score = Math.round((awarded / measuredMax) * 100);
    score = Math.max(0, Math.min(100, score));

    const codes = new Set(findings.map((finding) => finding.code));
    let cappedBy: string | null = null;
    for (const cap of CAPS) {
        if (codes.has(cap.code) && score > cap.cap) {
            score = cap.cap;
            cappedBy = cap.code;
        }
    }

    return {
        score,
        grade: gradeFor(score),
        cappedBy,
        provisional: measured.length < 4,
    };
}
