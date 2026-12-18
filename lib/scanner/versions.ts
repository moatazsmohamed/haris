import type { Finding } from './types';
import { RULES_BY_CODE } from './rules';
import type { HeadersMap } from './headers';

function make(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail, evidence };
}

/**
 * آخر إصدارات معروفة في قائمتنا. القائمة بتتحدث يدوي،
 * ومفيش أي كلام عن CVE: إحنا بنقول «أقدم من آخر إصدار» بس.
 */
const LATEST: Record<string, string> = {
    jquery: '3.7.1',
    bootstrap: '5.3.3',
    wordpress: '6.7.1',
};

export interface DetectedLibrary {
    name: string;
    version: string;
    latest: string;
    outdated: boolean;
}

export interface VersionScan {
    server: string | null;
    poweredBy: string | null;
    libraries: DetectedLibrary[];
}

function compare(a: string, b: string): number {
    const pa = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
    const pb = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
    const length = Math.max(pa.length, pb.length);
    for (let index = 0; index < length; index += 1) {
        const left = pa[index] ?? 0;
        const right = pb[index] ?? 0;
        if (left !== right) return left > right ? 1 : -1;
    }
    return 0;
}

export function detectVersions(headers: HeadersMap, body: string): VersionScan {
    const libraries: DetectedLibrary[] = [];
    const seen = new Set<string>();

    const patterns: { name: string; regex: RegExp }[] = [
        { name: 'jquery', regex: /jquery[.\-/@]?(\d+\.\d+(?:\.\d+)?)/gi },
        { name: 'bootstrap', regex: /bootstrap[.\-/@]?(\d+\.\d+(?:\.\d+)?)/gi },
    ];

    for (const pattern of patterns) {
        const match = pattern.regex.exec(body);
        if (match && !seen.has(pattern.name)) {
            seen.add(pattern.name);
            const version = match[1];
            const latest = LATEST[pattern.name];
            libraries.push({
                name: pattern.name,
                version,
                latest,
                outdated: compare(version, latest) < 0,
            });
        }
    }

    const generator = body.match(/<meta[^>]+name=["']generator["'][^>]+content=["']WordPress\s+([\d.]+)/i);
    if (generator && !seen.has('wordpress')) {
        const version = generator[1];
        const latest = LATEST.wordpress;
        libraries.push({ name: 'wordpress', version, latest, outdated: compare(version, latest) < 0 });
    }

    return {
        server: headers['server'] ?? null,
        poweredBy: headers['x-powered-by'] ?? null,
        libraries,
    };
}

/** ١٥ نقطة: لافتة السيرفر ٥، مكتبة قديمة ١٠. */
export function analyzeVersions(scan: VersionScan): { awarded: number; max: number; findings: Finding[] } {
    const findings: Finding[] = [];
    let awarded = 0;

    const bannerLeaks =
        Boolean(scan.poweredBy) || Boolean(scan.server && /\d/.test(scan.server ?? ''));

    if (bannerLeaks) {
        findings.push(
            make(
                'VER_SERVER_BANNER',
                { server: scan.server, poweredBy: scan.poweredBy },
                { server: scan.server, poweredBy: scan.poweredBy },
            ),
        );
    } else {
        awarded += 5;
    }

    const outdated = scan.libraries.filter((library) => library.outdated);
    if (outdated.length === 0) {
        awarded += 10;
    } else {
        const ratio = 1 - outdated.length / Math.max(scan.libraries.length, 1);
        awarded += Math.round(10 * ratio);
        findings.push(
            make(
                'VER_LIBRARY_OUTDATED',
                { outdated: outdated.length, detected: scan.libraries.length },
                { libraries: outdated.map((library) => `${library.name} ${library.version} (latest ${library.latest})`) },
            ),
        );
    }

    return { awarded, max: 15, findings };
}
