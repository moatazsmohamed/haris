import { BLOCKED_SUFFIXES, OWN_HOSTS, SHARED_PLATFORMS } from './scanner/constants';

export type HostCheck = { ok: true; host: string } | { ok: false; code: string; message: string };

const MESSAGES: Record<string, string> = {
    EMPTY_HOST: 'اكتب رابط الموقع الأول.',
    UNSUPPORTED_SCHEME: 'بنقبل http وhttps بس.',
    IP_LITERAL: 'العناوين الرقمية (IP) مش مقبولة. اكتب اسم النطاق.',
    LOCAL_HOST: 'ده نطاق محلي، مش موقع على الإنترنت.',
    SHARED_PLATFORM: 'النطاق ده على منصة مشتركة (زي vercel.app). ضيف نطاقك الخاص، لأن فحصه فحص للمنصة مش ليك.',
    INVALID_HOST: 'الشكل مش نطاق صحيح. مثال: example.com',
};

export function normalizeHostInput(input: string): string {
    const raw = String(input ?? '').trim();
    if (!raw) throw new Error('EMPTY_HOST');
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('UNSUPPORTED_SCHEME');
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (!host) throw new Error('EMPTY_HOST');
    return host;
}

/** نسخة الواجهة من فحص النطاق: نفس القواعد، من غير أي اتصال شبكة. */
export function checkHost(input: string): HostCheck {
    let host: string;
    try {
        host = normalizeHostInput(input);
    } catch (error) {
        const code = error instanceof Error ? error.message : 'INVALID_HOST';
        return { ok: false, code, message: MESSAGES[code] ?? MESSAGES.INVALID_HOST };
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[') || host.includes(':')) {
        return { ok: false, code: 'IP_LITERAL', message: MESSAGES.IP_LITERAL };
    }
    if (!host.includes('.')) {
        return { ok: false, code: 'INVALID_HOST', message: MESSAGES.INVALID_HOST };
    }
    if (host === 'localhost' || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
        return { ok: false, code: 'LOCAL_HOST', message: MESSAGES.LOCAL_HOST };
    }
    if (!OWN_HOSTS.includes(host)) {
        const platform = SHARED_PLATFORMS.find((item) => host === item || host.endsWith(`.${item}`));
        if (platform) return { ok: false, code: 'SHARED_PLATFORM', message: MESSAGES.SHARED_PLATFORM };
    }
    return { ok: true, host };
}

export function verifyTokenFor(host: string): string {
    // توكن ثابت للعرض في النسخة دي. في النسخة الحقيقية: ٣٢ بايت عشوائي من السيرفر.
    let hash = 0;
    for (let index = 0; index < host.length; index += 1) {
        hash = (hash * 31 + host.charCodeAt(index)) >>> 0;
    }
    const body = hash.toString(16).padStart(8, '0');
    return `haris-verify=${body}${body.split('').reverse().join('')}`;
}
