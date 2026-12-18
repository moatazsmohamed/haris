import type { Finding } from './types';
import { RULES_BY_CODE } from './rules';

export type HeadersMap = Record<string, string>;

const STRICT_REFERRER = new Set([
    'no-referrer',
    'same-origin',
    'strict-origin',
    'strict-origin-when-cross-origin',
]);

const SAFE_FRAME_OPTIONS = new Set(['DENY', 'SAMEORIGIN']);

function make(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return {
        code,
        category: rule.category,
        severity: rule.severity,
        title: rule.title,
        detail,
        evidence,
    };
}

function cspDirective(value: string, name: string): string | null {
    const parts = value.split(';').map((part) => part.trim()).filter(Boolean);
    for (const part of parts) {
        const [directive, ...rest] = part.split(/\s+/);
        if (directive.toLowerCase() === name) return rest.join(' ');
    }
    return null;
}

export interface HeadersAnalysis {
    awarded: number;
    max: number;
    findings: Finding[];
    notes: string[];
}

/**
 * ٣٠ نقطة موزعة على ٦ هيدرز.
 * الهيدرز اللي مفيهاش حالة وسط بتاخد النقاط كاملة أو صفر،
 * ما عدا HSTS (ناقص includeSubDomains) وCSP (فيها unsafe-inline).
 */
export function analyzeHeaders(headers: HeadersMap): HeadersAnalysis {
    const findings: Finding[] = [];
    const notes: string[] = [];
    let awarded = 0;

    // 1) Content-Security-Policy — 8
    const csp = headers['content-security-policy'];
    if (!csp) {
        findings.push(make('HDR_CSP_MISSING', { present: false }, { header: 'content-security-policy' }));
    } else {
        const scriptSrc = cspDirective(csp, 'script-src');
        const defaultSrc = cspDirective(csp, 'default-src');
        const inlineRisk = (scriptSrc ?? defaultSrc ?? '').includes("'unsafe-inline'");
        if (inlineRisk) {
            awarded += 3;
            findings.push(
                make(
                    'HDR_CSP_MISSING',
                    { present: true, issue: 'unsafe-inline', directive: scriptSrc ? 'script-src' : 'default-src' },
                    { csp: csp.slice(0, 240) },
                ),
            );
            notes.push('CSP موجودة بس فيها unsafe-inline.');
        } else {
            awarded += 8;
        }
    }

    // 2) HSTS — 6
    const hsts = headers['strict-transport-security'];
    if (!hsts) {
        findings.push(make('HDR_HSTS_MISSING', { present: false }, { header: 'strict-transport-security' }));
    } else {
        const maxAge = Number((hsts.match(/max-age=(\d+)/i) ?? [])[1] ?? 0);
        const includeSubDomains = /includeSubDomains/i.test(hsts);
        if (maxAge >= 15552000 && includeSubDomains) {
            awarded += 6;
        } else if (maxAge >= 15552000) {
            awarded += 4;
            findings.push(
                make('HDR_HSTS_MISSING', { present: true, issue: 'no-include-subdomains', maxAge }, { hsts }),
            );
        } else {
            awarded += maxAge > 0 ? 2 : 0;
            findings.push(make('HDR_HSTS_MISSING', { present: true, issue: 'short-max-age', maxAge }, { hsts }));
        }
    }

    // 3) X-Frame-Options أو frame-ancestors — 5
    const xfo = (headers['x-frame-options'] ?? '').toUpperCase();
    const frameAncestors = csp ? cspDirective(csp, 'frame-ancestors') : null;
    if (SAFE_FRAME_OPTIONS.has(xfo) || frameAncestors) {
        awarded += 5;
    } else {
        findings.push(
            make('HDR_FRAME_OPTIONS_MISSING', { present: false }, { xFrameOptions: headers['x-frame-options'] ?? null }),
        );
    }

    // 4) X-Content-Type-Options — 4
    if ((headers['x-content-type-options'] ?? '').toLowerCase() === 'nosniff') {
        awarded += 4;
    } else {
        findings.push(make('HDR_CONTENT_TYPE_MISSING', { present: false }));
    }

    // 5) Referrer-Policy — 4
    const referrer = (headers['referrer-policy'] ?? '').toLowerCase().split(',')[0]?.trim() ?? '';
    if (STRICT_REFERRER.has(referrer)) {
        awarded += 4;
    } else if (referrer === 'no-referrer-when-downgrade' || referrer === 'origin') {
        awarded += 2;
        findings.push(make('HDR_REFERRER_POLICY_MISSING', { present: true, issue: 'weak', value: referrer }));
    } else {
        findings.push(make('HDR_REFERRER_POLICY_MISSING', { present: false }));
    }

    // 6) Permissions-Policy — 3
    if ((headers['permissions-policy'] ?? '').trim().length > 0) {
        awarded += 3;
    } else {
        findings.push(make('HDR_PERMISSIONS_POLICY_MISSING', { present: false }));
    }

    return { awarded, max: 30, findings, notes };
}
