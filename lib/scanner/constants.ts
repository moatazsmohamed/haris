/**
 * قوائم مشتركة بين السيرفر والواجهة، من غير أي import من Node
 * عشان تتحمّل في المتصفح كمان.
 */

export const SHARED_PLATFORMS = [
    'vercel.app',
    'netlify.app',
    'github.io',
    'pages.dev',
    'web.app',
    'firebaseapp.com',
    'herokuapp.com',
    'wordpress.com',
    'blogspot.com',
    'onrender.com',
    'railway.app',
    'surge.sh',
    'duckdns.org',
    'repl.co',
    'glitch.me',
];

export const BLOCKED_SUFFIXES = ['.local', '.internal', '.localhost', '.test', '.invalid', '.example'];

export const OWN_HOSTS = ['mo3taz.me', 'icpc-hub.vercel.app'];

/**
 * النطاق الأساسي اللي بيحكم النطاقات الفرعية في SPF وDMARC.
 * قائمة مختصرة للتقييدات الشائعة، ومش بديل عن Public Suffix List في الإنتاج.
 */
const TWO_PART_SUFFIXES = new Set([
    'co.uk', 'org.uk', 'ac.uk', 'gov.uk',
    'com.eg', 'gov.eg', 'net.eg', 'org.eg',
    'com.sa', 'com.ae', 'com.qa', 'com.kw',
    'co.jp', 'co.in', 'co.za', 'co.il', 'co.nz',
    'com.au', 'net.au', 'com.br', 'com.tr', 'com.ng', 'com.mx',
]);

export function organizationalDomain(host: string): string {
    const parts = host.split('.').filter(Boolean);
    if (parts.length <= 2) return host;
    const lastTwo = parts.slice(-2).join('.');
    if (TWO_PART_SUFFIXES.has(lastTwo)) return parts.slice(-3).join('.');
    return lastTwo;
}
