import net from 'node:net';
import { BLOCKED_SUFFIXES, SHARED_PLATFORMS } from './constants';

/**
 * حماية الاتصال: مفيش فحص لنطاق مش بتاع صاحبه، ومفيش اتصال بشبكة داخلية.
 * كل الدوال هنا pure عشان تتختبر من غير شبكة.
 */


export function normalizeHost(input: string): string {
    const raw = String(input ?? '').trim();
    if (!raw) throw new Error('EMPTY_HOST');
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('UNSUPPORTED_SCHEME');
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (!host) throw new Error('EMPTY_HOST');
    return host;
}

export function isIpLiteral(host: string): boolean {
    return net.isIP(host.replace(/^\[|\]$/g, '')) !== 0;
}

export function isPrivateAddress(address: string): boolean {
    const ip = address.replace(/^\[|\]$/g, '').toLowerCase();

    if (net.isIPv4(ip)) {
        const [a, b] = ip.split('.').map(Number);
        if (a === 0) return true;
        if (a === 10) return true;
        if (a === 127) return true;
        if (a === 169 && b === 254) return true; // link-local + metadata 169.254.169.254
        if (a === 172 && b >= 16 && b <= 31) return true;
        if (a === 192 && b === 168) return true;
        if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
        if (a === 192 && b === 0) return true;
        if (a === 198 && (b === 18 || b === 19)) return true;
        if (a >= 224) return true; // multicast + reserved
        return false;
    }

    if (net.isIPv6(ip)) {
        if (ip === '::' || ip === '::1') return true;
        const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
        if (mapped) return isPrivateAddress(mapped[1]);
        const head = ip.split(':')[0] ?? '';
        if (/^f[cd][0-9a-f]{2}$/.test(head)) return true; // unique local
        if (/^fe[89ab][0-9a-f]$/.test(head)) return true; // link local
        return false;
    }

    // مش عنوان معروف: نعتبره غير آمن لحد ما نتحقق منه
    return true;
}

export interface HostPolicy {
    /** نطاقات مسموح لها حتى لو على منصة مشتركة (مواقع صاحب المنتج نفسه) */
    ownHosts?: string[];
    /** نطاقات ممنوعة بأمر صاحبها أو بأمر قانوني */
    blocklist?: string[];
}

export interface HostDecision {
    ok: boolean;
    reason?: string;
}

export function checkHostAllowed(host: string, policy: HostPolicy = {}): HostDecision {
    const ownHosts = (policy.ownHosts ?? []).map((item) => item.toLowerCase());
    const blocklist = (policy.blocklist ?? []).map((item) => item.toLowerCase());

    if (blocklist.includes(host)) {
        return { ok: false, reason: 'DOMAIN_BLOCKED' };
    }
    if (isIpLiteral(host)) {
        return { ok: false, reason: 'IP_LITERAL' };
    }
    if (!host.includes('.')) {
        return { ok: false, reason: 'INVALID_HOST' };
    }
    if (host === 'localhost' || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
        return { ok: false, reason: 'LOCAL_HOST' };
    }
    if (!ownHosts.includes(host)) {
        const platform = SHARED_PLATFORMS.find((item) => host === item || host.endsWith(`.${item}`));
        if (platform) {
            return { ok: false, reason: 'SHARED_PLATFORM' };
        }
    }
    return { ok: true };
}

/** كل العناوين اللي رجعها الـDNS لازم تكون عامة، وإلا الفحص بيقف */
export function allAddressesPublic(addresses: string[]): boolean {
    return addresses.length > 0 && addresses.every((address) => !isPrivateAddress(address));
}
