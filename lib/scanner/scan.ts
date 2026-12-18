import { promises as dnsLookup } from 'node:dns';
import { allAddressesPublic, checkHostAllowed, normalizeHost, type HostPolicy } from './guard';
import { organizationalDomain } from './constants';
import { analyzeTls, inspectTls } from './tls';
import { analyzeHeaders, type HeadersMap } from './headers';
import { analyzeCookies } from './cookies';
import { analyzeMailDns } from './dns';
import { analyzeVersions, detectVersions } from './versions';
import { computeScore } from './score';
import { RULES_BY_CODE } from './rules';
import type { CategoryScore, CheckStatus, Finding, ScanResult } from './types';

export const DEFAULT_USER_AGENT = 'HarisBot/0.1 (+https://haris.app/bot)';

const MAX_REDIRECTS = 3;
const MAX_REQUESTS = 8;
const REQUEST_TIMEOUT_MS = 10_000;
const BODY_LIMIT_BYTES = 512 * 1024;

export interface ScanOptions extends HostPolicy {
    userAgent?: string;
    timeoutMs?: number;
}

function categoryStatus(awarded: number, max: number): CheckStatus {
    if (awarded >= max) return 'pass';
    if (awarded <= 0) return 'fail';
    return 'warn';
}

function findingFor(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail, evidence };
}

async function timedFetch(url: string, userAgent: string, timeoutMs: number): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, {
            method: 'GET',
            redirect: 'manual',
            cache: 'no-store',
            headers: { 'user-agent': userAgent, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
            signal: controller.signal,
        });
    } finally {
        clearTimeout(timer);
    }
}

interface PageFetch {
    headers: HeadersMap;
    setCookies: string[];
    body: string;
    finalUrl: string;
    requests: number;
    crossHostRedirect: string | null;
}

/**
 * طلبات قليلة ومحسوبة: بندور على التحويلات على نفس النطاق بس،
 * وأي تحويل لنطاق تاني بيتسجل كملاحظة والفحص بيكمل على الأصل.
 */
async function fetchPage(host: string, userAgent: string, timeoutMs: number): Promise<PageFetch> {
    let current = `https://${host}/`;
    let redirects = 0;
    let requests = 0;
    let crossHostRedirect: string | null = null;

    while (requests < MAX_REQUESTS) {
        requests += 1;
        const response = await timedFetch(current, userAgent, timeoutMs);

        if ([301, 302, 303, 307, 308].includes(response.status)) {
            const location = response.headers.get('location');
            if (!location) break;
            const next = new URL(location, current);
            if (next.hostname.toLowerCase() !== host) {
                crossHostRedirect = next.hostname.toLowerCase();
                break;
            }
            if (redirects >= MAX_REDIRECTS) break;
            redirects += 1;
            current = next.toString();
            continue;
        }

        const headers: HeadersMap = {};
        response.headers.forEach((value, key) => {
            headers[key.toLowerCase()] = value;
        });

        const raw = await response.text();
        const body = raw.slice(0, BODY_LIMIT_BYTES);

        return {
            headers,
            setCookies: typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [],
            body,
            finalUrl: current,
            requests,
            crossHostRedirect,
        };
    }

    throw new Error('TOO_MANY_REQUESTS_OR_REDIRECTS');
}

/** هل النسخة غير المشفرة بتحوّل دائم لـhttps؟ */
async function checkHttpsRedirect(
    host: string,
    userAgent: string,
    timeoutMs: number,
): Promise<{ ok: boolean; detail: Record<string, unknown>; requests: number }> {
    try {
        const response = await timedFetch(`http://${host}/`, userAgent, timeoutMs);
        const location = response.headers.get('location') ?? '';
        const permanent = [301, 308].includes(response.status);
        const toHttps = location.toLowerCase().startsWith('https://');

        if (permanent && toHttps) {
            return { ok: true, detail: { status: response.status, location }, requests: 1 };
        }
        return {
            ok: false,
            detail: { status: response.status, location: location || null, issue: permanent ? 'not-https' : 'not-permanent' },
            requests: 1,
        };
    } catch (error) {
        return {
            ok: false,
            detail: { error: error instanceof Error ? error.message : 'HTTP_CHECK_FAILED' },
            requests: 1,
        };
    }
}

async function resolveAddresses(host: string): Promise<string[]> {
    const addresses: string[] = [];
    for (const resolver of [dnsLookup.resolve4, dnsLookup.resolve6]) {
        try {
            const found = await resolver(host);
            addresses.push(...found);
        } catch {
            // مفيش سجلات من النوع ده، وده طبيعي
        }
    }
    return addresses;
}

async function resolveTxt(name: string): Promise<string[]> {
    try {
        const records = await dnsLookup.resolveTxt(name);
        return records.map((chunks) => chunks.join(''));
    } catch {
        return [];
    }
}

function failedScan(host: string, error: string, startedAt: Date): ScanResult {
    return {
        host,
        status: 'failed',
        startedAt: startedAt.toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAt.getTime(),
        requestCount: 0,
        categories: [],
        findings: [],
        score: null,
        grade: null,
        cappedBy: null,
        provisional: true,
        error,
    };
}

export async function scanSite(input: string, options: ScanOptions = {}): Promise<ScanResult> {
    const startedAt = new Date();
    const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;

    let host: string;
    try {
        host = normalizeHost(input);
    } catch (error) {
        return failedScan(String(input), error instanceof Error ? error.message : 'INVALID_URL', startedAt);
    }

    const decision = checkHostAllowed(host, { ownHosts: options.ownHosts, blocklist: options.blocklist });
    if (!decision.ok) {
        return failedScan(host, decision.reason ?? 'HOST_NOT_ALLOWED', startedAt);
    }

    const addresses = await resolveAddresses(host);
    if (addresses.length === 0) {
        return failedScan(host, 'DNS_NOT_RESOLVED', startedAt);
    }
    if (!allAddressesPublic(addresses)) {
        return failedScan(host, 'PRIVATE_ADDRESS', startedAt);
    }

    let requestCount = 0;
    const categories: CategoryScore[] = [];
    const findings: Finding[] = [];

    // 1) الشهادة والتشفير
    const tlsInfo = await inspectTls(host, addresses[0], timeoutMs);
    const tls = analyzeTls(tlsInfo);
    if (!tls.reachable) {
        return { ...failedScan(host, 'TLS_UNREACHABLE', startedAt), findings: tls.findings };
    }

    const redirect = await checkHttpsRedirect(host, userAgent, timeoutMs);
    requestCount += redirect.requests;
    const tlsFindings = [...tls.findings];
    if (!redirect.ok) {
        tlsFindings.push(findingFor('REDIRECT_HTTPS_MISSING', redirect.detail, redirect.detail));
    }

    categories.push({
        category: 'tls',
        status: categoryStatus(tls.awarded, tls.max),
        awarded: tls.awarded,
        max: tls.max,
    });
    findings.push(...tlsFindings);

    // 2) الصفحة الرئيسية: هيدرز وكوكيز وإصدارات
    let page: PageFetch | null = null;
    try {
        page = await fetchPage(host, userAgent, timeoutMs);
        requestCount += page.requests;
    } catch (error) {
        categories.push({ category: 'headers', status: 'error', awarded: 0, max: 30 });
        categories.push({ category: 'cookies', status: 'error', awarded: 0, max: 20 });
        categories.push({ category: 'versions', status: 'error', awarded: 0, max: 15 });
    }

    if (page) {
        const headers = analyzeHeaders(page.headers);
        categories.push({
            category: 'headers',
            status: categoryStatus(headers.awarded, headers.max),
            awarded: headers.awarded,
            max: headers.max,
        });
        findings.push(...headers.findings);

        const cookies = analyzeCookies(page.setCookies);
        categories.push({
            category: 'cookies',
            status: categoryStatus(cookies.awarded, cookies.max),
            awarded: cookies.awarded,
            max: cookies.max,
        });
        findings.push(...cookies.findings);

        const versions = analyzeVersions(detectVersions(page.headers, page.body));
        categories.push({
            category: 'versions',
            status: categoryStatus(versions.awarded, versions.max),
            awarded: versions.awarded,
            max: versions.max,
        });
        findings.push(...versions.findings);
    }

    // 3) البريد والـDNS
    try {
        const org = organizationalDomain(host);
        const hasSpf = (records: string[]) => records.some((record) => /^v=spf1\b/i.test(record));
        const hasDmarc = (records: string[]) => records.some((record) => /^v=DMARC1\b/i.test(record));

        let [spfRecords, dmarcRecords] = await Promise.all([resolveTxt(host), resolveTxt(`_dmarc.${host}`)]);

        // النطاق الفرعي بيرث SPF وDMARC من النطاق الأساسي
        if (org !== host && !hasSpf(spfRecords)) {
            const parentSpf = await resolveTxt(org);
            if (hasSpf(parentSpf)) spfRecords = parentSpf;
        }
        if (org !== host && !hasDmarc(dmarcRecords)) {
            const parentDmarc = await resolveTxt(`_dmarc.${org}`);
            if (hasDmarc(parentDmarc)) dmarcRecords = parentDmarc;
        }
        const mail = analyzeMailDns(spfRecords, dmarcRecords);
        categories.push({
            category: 'email',
            status: categoryStatus(mail.awarded, mail.max),
            awarded: mail.awarded,
            max: mail.max,
        });
        findings.push(...mail.findings);
    } catch {
        categories.push({ category: 'email', status: 'error', awarded: 0, max: 10 });
    }

    const scored = computeScore(categories, findings);
    const measured = categories.filter((item) => item.status !== 'error' && item.status !== 'skipped');

    return {
        host,
        status: measured.length === categories.length ? 'succeeded' : 'partial',
        startedAt: startedAt.toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAt.getTime(),
        requestCount,
        categories,
        findings,
        score: scored.score,
        grade: scored.grade,
        cappedBy: scored.cappedBy,
        provisional: scored.provisional,
    };
}
