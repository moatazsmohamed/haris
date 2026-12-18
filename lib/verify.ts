import { promises as dns } from 'node:dns';
import { timingSafeEqual } from 'node:crypto';
import { allAddressesPublic, checkHostAllowed } from './scanner/guard';
import { sha256 } from './auth';

/**
 * إثبات الملكية بثلاث طرق: سجل TXT، ملف على /.well-known/، أو وسم meta.
 * المقارنة دائمًا بالـhash: الداتايز بتخزن sha256 للتوكن بس، مش التوكن نفسه.
 * وأي اتصال بيعدي على نفس حمايات الـSSRF بتاعة المحرك (عنوان عام بس، إعادة تحويل على نفس النطاق).
 */

export const VERIFY_METHODS = ['dns_txt', 'html_file', 'meta_tag'] as const;
export type VerifyMethod = (typeof VERIFY_METHODS)[number];

export function isVerifyMethod(value: unknown): value is VerifyMethod {
    return typeof value === 'string' && (VERIFY_METHODS as readonly string[]).includes(value);
}

export const VERIFY_PREFIX = 'haris-verify=';
export const VERIFY_FILE_PATH = '/.well-known/haris-verify.txt';
export const VERIFY_TXT_NAME = (host: string) => `_haris.${host}`;

const TIMEOUT_MS = 8000;
const MAX_BODY = 64 * 1024;
const MAX_REDIRECTS = 3;

export type VerifyResult =
    | { ok: true; evidence: Record<string, unknown> }
    | { ok: false; message: string; evidence?: Record<string, unknown> };

export function newVerifyToken(secret: string): string {
    return `${VERIFY_PREFIX}${secret}`;
}

/** مقارنة ثابتة الزمن: sha256 للمحتوى مقابل الـhash المخزن. */
export function tokenMatches(content: string, tokenHash: string): boolean {
    const expected = Buffer.from(tokenHash, 'hex');
    const actual = Buffer.from(sha256(content.trim()), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** بيطلع قيمة content من وسم meta اسمه haris-verify، أو null. */
export function parseMetaToken(html: string): string | null {
    const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
    for (const tag of tags) {
        const name = tag.match(/\bname\s*=\s*["']([^"']+)["']/i)?.[1];
        if (name?.toLowerCase() !== 'haris-verify') continue;
        const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1];
        if (content) return content.trim();
    }
    return null;
}

async function resolveAddresses(host: string): Promise<string[]> {
    const addresses: string[] = [];
    for (const resolver of [dns.resolve4, dns.resolve6]) {
        try {
            addresses.push(...(await resolver(host)));
        } catch {
            // مفيش سجلات من النوع ده، وده طبيعي
        }
    }
    return addresses;
}

type FetchResult = { ok: true; body: string; status: number } | { ok: false; message: string };

async function safeFetch(host: string, path: string): Promise<FetchResult> {
    const decision = checkHostAllowed(host);
    if (!decision.ok) return { ok: false, message: `النطاق مش مسموح للتحقق (${decision.reason}).` };

    const addresses = await resolveAddresses(host);
    if (addresses.length === 0) return { ok: false, message: 'النطاق مش بيحل (DNS). اتأكد إنه شغال.' };
    if (!allAddressesPublic(addresses)) {
        return { ok: false, message: 'النطاق بيشاور على عنوان داخلي، والتحقق بيقف.' };
    }

    let current = `https://${host}${path}`;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        let response: Response;
        try {
            response = await fetch(current, {
                redirect: 'manual',
                cache: 'no-store',
                signal: AbortSignal.timeout(TIMEOUT_MS),
                headers: { 'user-agent': 'HarisOwnershipVerifier/1.0' },
            });
        } catch {
            return { ok: false, message: `مقدرناش نوصل لـ${current}. اتأكد إن الموقع شغال.` };
        }

        if ([301, 302, 303, 307, 308].includes(response.status)) {
            const location = response.headers.get('location');
            if (!location) return { ok: false, message: 'الموقع رجّع تحويل من غير عنوان.' };
            const next = new URL(location, current);
            if (next.hostname.toLowerCase() !== host) {
                return { ok: false, message: 'الموقع بيحوّل لنطاق تاني، والتحقق بيكمل على النطاق الأصلي بس.' };
            }
            current = next.toString();
            continue;
        }

        if (!response.ok) return { ok: false, message: `الطلب رجّع ${response.status} على ${current}.` };
        const raw = await response.text();
        return { ok: true, body: raw.slice(0, MAX_BODY), status: response.status };
    }

    return { ok: false, message: 'تحويلات كتير أوي على نفس النطاق.' };
}

async function resolveTxt(name: string): Promise<string[]> {
    try {
        const records = await dns.resolveTxt(name);
        return records.map((chunks) => chunks.join(''));
    } catch {
        return [];
    }
}

export async function verifyOwnership(
    hostname: string,
    tokenHash: string,
    method: VerifyMethod,
): Promise<VerifyResult> {
    if (method === 'dns_txt') {
        const name = VERIFY_TXT_NAME(hostname);
        const records = await resolveTxt(name);
        if (records.length === 0) {
            return { ok: false, message: `مفيش سجل TXT على ${name}. ضيف السجل واستنى الانتشار.` };
        }
        const matched = records.some((record) => tokenMatches(record, tokenHash));
        return matched
            ? { ok: true, evidence: { method, name, records: records.length } }
            : { ok: false, message: 'السجل موجود بس القيمة مش مطابقة للتوكن.' };
    }

    if (method === 'html_file') {
        const result = await safeFetch(hostname, VERIFY_FILE_PATH);
        if (!result.ok) return { ok: false, message: result.message };
        return tokenMatches(result.body, tokenHash)
            ? { ok: true, evidence: { method, path: VERIFY_FILE_PATH, status: result.status } }
            : { ok: false, message: 'الملف موجود بس المحتوى مش مطابق للتوكن.' };
    }

    const result = await safeFetch(hostname, '/');
    if (!result.ok) return { ok: false, message: result.message };
    const content = parseMetaToken(result.body);
    if (!content) {
        return { ok: false, message: 'مفيش وسم <meta name="haris-verify"> في الصفحة الرئيسية.' };
    }
    return tokenMatches(newVerifyToken(content), tokenHash)
        ? { ok: true, evidence: { method, page: '/' } }
        : { ok: false, message: 'الوسم موجود بس القيمة مش مطابقة للتوكن.' };
}
