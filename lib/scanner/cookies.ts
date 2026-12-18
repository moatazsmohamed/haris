import type { Finding } from './types';
import { RULES_BY_CODE } from './rules';

export interface CookieInfo {
    name: string;
    secure: boolean;
    httpOnly: boolean;
    sameSite: string | null;
    session: boolean;
}

function make(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail, evidence };
}

/** بنقرا الأسماء والأعلام بس، قيمة الكوكي ما بتتخزنش ولا بتظهر. */
export function parseCookies(setCookieHeaders: string[]): CookieInfo[] {
    const cookies: CookieInfo[] = [];
    for (const header of setCookieHeaders) {
        const [pair, ...attributeParts] = header.split(';');
        const name = (pair.split('=')[0] ?? '').trim();
        if (!name) continue;
        const attributes = attributeParts.map((part) => part.trim().toLowerCase());
        const sameSiteAttr = attributes.find((attr) => attr.startsWith('samesite='));
        cookies.push({
            name,
            secure: attributes.includes('secure'),
            httpOnly: attributes.includes('httponly'),
            sameSite: sameSiteAttr ? sameSiteAttr.split('=')[1] : null,
            session: !attributes.some((attr) => attr.startsWith('expires=') || attr.startsWith('max-age=')),
        });
    }
    return cookies;
}

export interface CookieAnalysis {
    awarded: number;
    max: number;
    findings: Finding[];
    total: number;
    sessionCount: number;
}

/**
 * ٢٠ نقطة بنسبة: Secure ٨، HttpOnly ٦، SameSite ٦.
 * موقع مفيهوش كوكيز بياخد النقاط كاملة، وده مش تغاضي، ده غياب خطر.
 */
export function analyzeCookies(setCookieHeaders: string[]): CookieAnalysis {
    const cookies = parseCookies(setCookieHeaders);
    const findings: Finding[] = [];
    const total = cookies.length;

    if (total === 0) {
        return { awarded: 20, max: 20, findings, total: 0, sessionCount: 0 };
    }

    const sessionCookies = cookies.filter((cookie) => cookie.session);
    const secureOk = cookies.filter((cookie) => cookie.secure).length;
    const httpOnlyOk = sessionCookies.filter((cookie) => cookie.httpOnly).length;
    const sameSiteOk = cookies.filter((cookie) => cookie.sameSite === 'lax' || cookie.sameSite === 'strict').length;

    const secureAward = Math.round((8 * secureOk) / total);
    const httpOnlyAward = sessionCookies.length ? Math.round((6 * httpOnlyOk) / sessionCookies.length) : 6;
    const sameSiteAward = Math.round((6 * sameSiteOk) / total);

    if (secureOk < total) {
        findings.push(
            make(
                'COOKIE_NOT_SECURE',
                { total, failing: total - secureOk },
                { cookies: cookies.filter((cookie) => !cookie.secure).map((cookie) => cookie.name) },
            ),
        );
    }
    if (httpOnlyOk < sessionCookies.length) {
        findings.push(
            make(
                'COOKIE_NOT_HTTPONLY',
                { sessionCookies: sessionCookies.length, failing: sessionCookies.length - httpOnlyOk },
                { cookies: sessionCookies.filter((cookie) => !cookie.httpOnly).map((cookie) => cookie.name) },
            ),
        );
    }
    if (sameSiteOk < total) {
        findings.push(
            make(
                'COOKIE_SAMESITE_WEAK',
                { total, failing: total - sameSiteOk },
                {
                    cookies: cookies
                        .filter((cookie) => cookie.sameSite !== 'lax' && cookie.sameSite !== 'strict')
                        .map((cookie) => `${cookie.name}: ${cookie.sameSite ?? 'none'}`),
                },
            ),
        );
    }

    return {
        awarded: secureAward + httpOnlyAward + sameSiteAward,
        max: 20,
        findings,
        total,
        sessionCount: sessionCookies.length,
    };
}
