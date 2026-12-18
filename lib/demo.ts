import { RULES_BY_CODE } from './scanner/rules';
import type { CategoryScore, Finding, Grade, ScanResult } from './scanner/types';

/**
 * بيانات تجريبية للشاشات قبل ما تتوصل قاعدة البيانات.
 * نفس شكل نتيجة المحرك بالظبط، عشان الاستبدال يبقى سطر واحد بعدين.
 */

function finding(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail, evidence };
}

export interface DemoSite {
    id: string;
    hostname: string;
    status: 'verified' | 'pending_verification';
    score: number | null;
    grade: Grade | null;
    lastScanAt: string;
    nextScanAt: string;
    history: { score: number; at: string }[];
    scan: ScanResult;
}

function scan(partial: {
    host: string;
    categories: CategoryScore[];
    findings: Finding[];
    score: number;
    grade: Grade;
    cappedBy?: string | null;
    finishedAt: string;
}): ScanResult {
    return {
        host: partial.host,
        status: 'succeeded',
        startedAt: partial.finishedAt,
        finishedAt: partial.finishedAt,
        durationMs: 6120,
        requestCount: 4,
        categories: partial.categories,
        findings: partial.findings,
        score: partial.score,
        grade: partial.grade,
        cappedBy: partial.cappedBy ?? null,
        provisional: false,
    };
}

const icpcFindings: Finding[] = [
    finding(
        'HDR_CSP_MISSING',
        { present: false },
        { header: 'content-security-policy', checkedUrl: 'https://icpc-hub.vercel.app/' },
    ),
    finding('HDR_HSTS_MISSING', { present: false }, { header: 'strict-transport-security' }),
    finding('HDR_FRAME_OPTIONS_MISSING', { present: false }, { xFrameOptions: null }),
    finding(
        'COOKIE_NOT_SECURE',
        { total: 2, failing: 1 },
        { cookies: ['next-auth.session-token'] },
    ),
    finding(
        'VER_LIBRARY_OUTDATED',
        { outdated: 1, detected: 1 },
        { libraries: ['jquery 1.12.4 (latest 3.7.1)'] },
    ),
    finding('DNS_DMARC_MISSING', { records: 0 }, { checked: 'TXT _dmarc' }),
];

const moatazFindings: Finding[] = [
    finding('HDR_PERMISSIONS_POLICY_MISSING', { present: false }),
    finding('HDR_REFERRER_POLICY_MISSING', { present: true, issue: 'weak', value: 'no-referrer-when-downgrade' }),
    finding('TLS_CERT_EXPIRING', { daysRemaining: 21 }, { validTo: 'Jan 8 23:59:59 2027 GMT' }),
    finding('VER_SERVER_BANNER', { server: 'nginx/1.24.0', poweredBy: null }, { server: 'nginx/1.24.0' }),
];

export const demoSites: DemoSite[] = [
    {
        id: 'mo3taz',
        hostname: 'mo3taz.me',
        status: 'verified',
        score: 78,
        grade: 'B',
        lastScanAt: '2026-12-18T09:40:00.000Z',
        nextScanAt: '2026-12-25T09:40:00.000Z',
        history: [
            { score: 64, at: '2026-11-20T09:00:00.000Z' },
            { score: 71, at: '2026-11-27T09:00:00.000Z' },
            { score: 69, at: '2026-12-04T09:00:00.000Z' },
            { score: 75, at: '2026-12-11T09:00:00.000Z' },
            { score: 78, at: '2026-12-18T09:40:00.000Z' },
        ],
        scan: scan({
            host: 'mo3taz.me',
            finishedAt: '2026-12-18T09:40:00.000Z',
            score: 78,
            grade: 'B',
            categories: [
                { category: 'tls', status: 'warn', awarded: 20, max: 25 },
                { category: 'headers', status: 'warn', awarded: 24, max: 30 },
                { category: 'cookies', status: 'pass', awarded: 20, max: 20 },
                { category: 'versions', status: 'warn', awarded: 10, max: 15 },
                { category: 'email', status: 'pass', awarded: 10, max: 10 },
            ],
            findings: moatazFindings,
        }),
    },
    {
        id: 'icpc-hub',
        hostname: 'icpc-hub.vercel.app',
        status: 'verified',
        score: 62,
        grade: 'C',
        lastScanAt: '2026-12-18T08:15:00.000Z',
        nextScanAt: '2026-12-25T08:15:00.000Z',
        history: [
            { score: 48, at: '2026-11-20T08:00:00.000Z' },
            { score: 55, at: '2026-11-27T08:00:00.000Z' },
            { score: 60, at: '2026-12-04T08:00:00.000Z' },
            { score: 58, at: '2026-12-11T08:00:00.000Z' },
            { score: 62, at: '2026-12-18T08:15:00.000Z' },
        ],
        scan: scan({
            host: 'icpc-hub.vercel.app',
            finishedAt: '2026-12-18T08:15:00.000Z',
            score: 62,
            grade: 'C',
            categories: [
                { category: 'tls', status: 'pass', awarded: 25, max: 25 },
                { category: 'headers', status: 'fail', awarded: 11, max: 30 },
                { category: 'cookies', status: 'warn', awarded: 12, max: 20 },
                { category: 'versions', status: 'warn', awarded: 6, max: 15 },
                { category: 'email', status: 'warn', awarded: 8, max: 10 },
            ],
            findings: icpcFindings,
        }),
    },
    {
        id: 'new-site',
        hostname: 'shop.example.com',
        status: 'pending_verification',
        score: null,
        grade: null,
        lastScanAt: '',
        nextScanAt: '',
        history: [],
        scan: scan({
            host: 'shop.example.com',
            finishedAt: '2026-12-18T08:00:00.000Z',
            score: 0,
            grade: 'F',
            categories: [],
            findings: [],
        }),
    },
];

export function getDemoSite(id: string): DemoSite | undefined {
    return demoSites.find((site) => site.id === id);
}

export function severityCounts(findings: Finding[]): Record<string, number> {
    return findings.reduce<Record<string, number>>((acc, item) => {
        acc[item.severity] = (acc[item.severity] ?? 0) + 1;
        return acc;
    }, {});
}

export function formatDate(iso: string): string {
    if (!iso) return '—';
    const date = new Date(iso);
    return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
