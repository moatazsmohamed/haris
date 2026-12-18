export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type Category = 'tls' | 'headers' | 'cookies' | 'versions' | 'email';
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'error' | 'skipped';
export type ScanStatus = 'succeeded' | 'partial' | 'failed';
export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface Finding {
    code: string;
    category: Category;
    severity: Severity;
    title: string;
    detail: Record<string, unknown>;
    evidence: Record<string, unknown>;
}

export interface CategoryScore {
    category: Category;
    status: CheckStatus;
    awarded: number;
    max: number;
}

export interface ScanResult {
    host: string;
    status: ScanStatus;
    startedAt: string;
    finishedAt: string;
    durationMs: number;
    requestCount: number;
    categories: CategoryScore[];
    findings: Finding[];
    score: number | null;
    grade: Grade | null;
    cappedBy: string | null;
    provisional: boolean;
    error?: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
    tls: 'الشهادة والتشفير',
    headers: 'هيدرز الأمان',
    cookies: 'الكوكيز',
    versions: 'الإصدارات المكشوفة',
    email: 'البريد والـDNS',
};

export const SEVERITY_LABELS: Record<Severity, string> = {
    critical: 'حرجة',
    high: 'عالية',
    medium: 'متوسطة',
    low: 'منخفضة',
    info: 'معلوماتية',
};

export const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];
