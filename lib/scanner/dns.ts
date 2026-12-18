import type { Finding } from './types';
import { RULES_BY_CODE } from './rules';

function make(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail, evidence };
}

export interface DnsAnalysis {
    awarded: number;
    max: number;
    findings: Finding[];
    notes: string[];
}

/** SPF: سجل واحد بس، وآخره -all أو ~all. أكتر من سجل = خطأ إعداد. */
export function analyzeSpf(txtRecords: string[]): { awarded: number; finding?: Finding; note?: string } {
    const spf = txtRecords.map((record) => record.replace(/^"|"$/g, '')).filter((record) => /^v=spf1\b/i.test(record));

    if (spf.length === 0) {
        return {
            awarded: 0,
            finding: make('DNS_SPF_MISSING', { records: 0 }, { checked: 'TXT @' }),
        };
    }
    if (spf.length > 1) {
        return {
            awarded: 0,
            finding: make('DNS_SPF_MISSING', { records: spf.length, issue: 'multiple' }, { records: spf.length }),
            note: 'أكتر من سجل SPF على النطاق، وده بيلغي التأثير.',
        };
    }

    const record = spf[0];
    if (/-all\b/.test(record)) return { awarded: 5 };
    if (/~all\b/.test(record)) return { awarded: 4, note: 'SPF موجود بـ~all، وده تساهل مش رفض.' };
    return {
        awarded: 2,
        finding: make('DNS_SPF_MISSING', { records: 1, issue: 'soft' }, { record: record.slice(0, 120) }),
    };
}

/** DMARC: p=reject أو quarantine = كامل، p=none = مراقبة بس. */
export function analyzeDmarc(txtRecords: string[]): { awarded: number; finding?: Finding; note?: string } {
    const dmarc = txtRecords
        .map((record) => record.replace(/^"|"$/g, ''))
        .filter((record) => /^v=DMARC1\b/i.test(record));

    if (dmarc.length === 0) {
        return {
            awarded: 0,
            finding: make('DNS_DMARC_MISSING', { records: 0 }, { checked: 'TXT _dmarc' }),
        };
    }

    const record = dmarc[0];
    const policy = (record.match(/p=([a-z]+)/i) ?? [])[1]?.toLowerCase();
    if (policy === 'reject' || policy === 'quarantine') {
        return { awarded: 5 };
    }
    return {
        awarded: 2,
        finding: make('DNS_DMARC_MISSING', { records: dmarc.length, issue: 'monitor-only', policy }, { record: record.slice(0, 160) }),
        note: 'DMARC في وضع المراقبة بس (p=none).',
    };
}

export function analyzeMailDns(spfRecords: string[], dmarcRecords: string[]): DnsAnalysis {
    const spf = analyzeSpf(spfRecords);
    const dmarc = analyzeDmarc(dmarcRecords);
    const findings: Finding[] = [];
    const notes: string[] = [];

    if (spf.finding) findings.push(spf.finding);
    if (dmarc.finding) findings.push(dmarc.finding);
    if (spf.note) notes.push(spf.note);
    if (dmarc.note) notes.push(dmarc.note);

    return { awarded: spf.awarded + dmarc.awarded, max: 10, findings, notes };
}
