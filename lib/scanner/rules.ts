import type { Category, Severity } from './types';

export interface CheckRule {
    code: string;
    category: Category;
    severity: Severity;
    title: string;
    /** أقصى نقاط بتتخصم لو الفحص فشل */
    points: number;
    /** الشرح اللي بيظهر في التقرير لو الـAI مش متاح */
    why: string;
    steps: string[];
}

/**
 * مصدر الحقيقة الوحيد لأكواد الثغرات.
 * أي كود جديد يتضاف هنا الأول، وبعدها المحرك، وبعدها القالب العربي.
 */
export const RULES: CheckRule[] = [
    {
        code: 'TLS_CERT_INVALID',
        category: 'tls',
        severity: 'critical',
        title: 'شهادة الأمان غير صالحة',
        points: 12,
        why: 'المتصفح بيعرض تحذير للزائر، وأي بيانات بتتبعت للموقع بتبقى مكشوفة لللي على الشبكة.',
        steps: [
            'تأكد إن الشهادة مطابقة للنطاق اللي بتستخدمه (بدون www أو معاه).',
            'جدد الشهادة من مزوّد الاستضافة، ولو مجانية استخدم Let\u2019s Encrypt.',
            'اختبر النطاق بعد التجديد وتأكد إن السلسلة كاملة (full chain) مش ناقصة.',
        ],
    },
    {
        code: 'TLS_CERT_EXPIRING',
        category: 'tls',
        severity: 'medium',
        title: 'الشهادة قربت تنتهي',
        points: 5,
        why: 'التجديد المنسي أشهر سبب لسقوط موقع فجأة وتحذير لكل الزوار.',
        steps: [
            'جدّد الشهادة قبل الانتهاء بأسبوعين على الأقل.',
            'فعّل التجديد التلقائي عند مزوّد الاستضافة.',
            'ضيف تنبيه على إيميلك قبل الانتهاء بشهر.',
        ],
    },
    {
        code: 'TLS_PROTOCOL_WEAK',
        category: 'tls',
        severity: 'high',
        title: 'إصدار تشفير قديم شغال',
        points: 8,
        why: 'TLS 1.0 و1.1 فيهم ثغرات معروفة ومتكسرة عمليًا، ومفيش داعي إنهم يفضلوا شغالين.',
        steps: [
            'اقفل TLS 1.0 و1.1 من إعدادات السيرفر أو الاستضافة.',
            'سيب TLS 1.2 و1.3 بس.',
            'أعد الفحص وتأكد إن الاتصال القديم بيرفض.',
        ],
    },
    {
        code: 'REDIRECT_HTTPS_MISSING',
        category: 'tls',
        severity: 'high',
        title: 'الموقع بيفتح على http من غير تحويل دائم',
        points: 0,
        why: 'لو النسخة غير المشفرة بتفتح عادي، الزائر ممكن يوصل عليها قبل التحويل، وأي بيانات في أول طلب بتبقى مكشوفة.',
        steps: [
            'خلي أي طلب على http يتحول 301 لـhttps على مستوى السيرفر أو الاستضافة.',
            'تأكد إن التحويل مش حلقة ولا 302 مؤقت.',
            'بعد ما تظبط، فعّل HSTS عشان المتصفح مايحاولش http أصلًا.',
        ],
    },
    {
        code: 'HDR_CSP_MISSING',
        category: 'headers',
        severity: 'high',
        title: 'سياسة أمان المحتوى (CSP) غير موجودة',
        points: 8,
        why: 'CSP أقوى خط دفاع ضد حقن سكربت في صفحاتك، وبدونها أي سكربت بيتحط في الصفحة بيتنفذ.',
        steps: [
            "ابدأ بهيدر مراقبة بس: Content-Security-Policy-Report-Only مع default-src 'self'.",
            'راقب التقارير أسبوع، وبعدها فعّل الهيدر الفعلي.',
            'استخدم nonce للسكربتات اللي محتاجة تشتغل، بدل unsafe-inline.',
        ],
    },
    {
        code: 'HDR_HSTS_MISSING',
        category: 'headers',
        severity: 'medium',
        title: 'هيدر HSTS غير موجود',
        points: 6,
        why: 'بدون HSTS أول طلب من الزائر ممكن يروح على نسخة غير مشفرة قبل التحويل.',
        steps: [
            'ضيف: Strict-Transport-Security: max-age=31536000; includeSubDomains',
            'تأكد إن كل النطاقات الفرعية شغالة على https قبل includeSubDomains.',
            'لو لسه بتبدأ، ابدأ بـmax-age صغير وزوّده بعد أسبوع.',
        ],
    },
    {
        code: 'HDR_FRAME_OPTIONS_MISSING',
        category: 'headers',
        severity: 'medium',
        title: 'الصفحة ممكن تتحط جوه إطار',
        points: 5,
        why: 'بدون حماية الإطار، حد يقدر يحط صفحتك جوه صفحته ويخلي الزائر يدوس على حاجة مش شايفها (clickjacking).',
        steps: [
            'ضيف X-Frame-Options: SAMEORIGIN.',
            "أو الأفضل: frame-ancestors 'self' في CSP.",
            'اختبر إن أي إطار خارجي اتمنع.',
        ],
    },
    {
        code: 'HDR_CONTENT_TYPE_MISSING',
        category: 'headers',
        severity: 'low',
        title: 'هيدر nosniff غير موجود',
        points: 4,
        why: 'المتصفح ممكن يخمّن نوع الملف ويشغّل حاجة مش المفروض تتشغل.',
        steps: ['ضيف X-Content-Type-Options: nosniff.', 'تأكد إن كل الملفات بترجع بـContent-Type صح.'],
    },
    {
        code: 'HDR_REFERRER_POLICY_MISSING',
        category: 'headers',
        severity: 'low',
        title: 'سياسة الـReferrer غير محددة',
        points: 4,
        why: 'بدونها مسارات داخلية بتتسرب لمواقع تانية لما الزائر يدوس على لينك خارجي.',
        steps: [
            'ضيف Referrer-Policy: strict-origin-when-cross-origin.',
            'لو عندك صفحات حساسة، استخدم no-referrer عليها.',
        ],
    },
    {
        code: 'HDR_PERMISSIONS_POLICY_MISSING',
        category: 'headers',
        severity: 'low',
        title: 'صلاحيات المتصفح مفتوحة',
        points: 3,
        why: 'أي سكربت داخل الصفحة يقدر يطلب الكاميرا والميكروفون والموقع لو مفيش Permissions-Policy.',
        steps: ['ضيف Permissions-Policy: camera=(), microphone=(), geolocation=().', 'افتح بس اللي محتاجه فعلًا.'],
    },
    {
        code: 'COOKIE_NOT_SECURE',
        category: 'cookies',
        severity: 'high',
        title: 'كوكي بيتبعت بدون Secure',
        points: 8,
        why: 'بدون Secure الكوكي بيسافر على http وبيتسرق على أي شبكة مفتوحة.',
        steps: [
            'ضيف Secure لكل كوكيز الجلسة.',
            'تأكد إن الموقع كله على https قبل التفعيل.',
        ],
    },
    {
        code: 'COOKIE_NOT_HTTPONLY',
        category: 'cookies',
        severity: 'medium',
        title: 'كوكي الجلسة مقروء من JavaScript',
        points: 6,
        why: 'HttpOnly بيمنع أي سكربت من قراءة الكوكي، وده أهم خط ضد سرقة الجلسة.',
        steps: ['ضيف HttpOnly لكوكيز الجلسة من كود السيرفر.', 'متخليش الكوكي في متناول الواجهة أصلًا.'],
    },
    {
        code: 'COOKIE_SAMESITE_WEAK',
        category: 'cookies',
        severity: 'medium',
        title: 'إعداد SameSite ضعيف',
        points: 6,
        why: 'SameSite=None بدون Secure بيفتح باب CSRF على حساب المستخدم.',
        steps: ['استخدم SameSite=Lax أو Strict لكوكيز الجلسة.', 'لو محتاج None، خليه مع Secure بس.'],
    },
    {
        code: 'VER_SERVER_BANNER',
        category: 'versions',
        severity: 'low',
        title: 'السيرفر بيعلن اسمه وإصداره',
        points: 5,
        why: 'اللافتة بتقول للمهاجم إيه اللي يدوّر عليه بالظبط.',
        steps: ['اقفل ServerTokens في Apache أو server_tokens off في nginx.', 'شيل X-Powered-By.'],
    },
    {
        code: 'VER_LIBRARY_OUTDATED',
        category: 'versions',
        severity: 'medium',
        title: 'مكتبة واجهة بإصدار قديم',
        points: 10,
        why: 'المكتبة القديمة ثغرة جاهزة، ومفيش داعي إن أي حد يعرف إصدارها من بره.',
        steps: [
            'حدّث المكتبة لآخر إصدار مستقر.',
            'شيل أي مكتبة مش مستخدمة.',
            'أعد الفحص وتأكد إن الإصدار القديم مش ظاهر.',
        ],
    },
    {
        code: 'DNS_SPF_MISSING',
        category: 'email',
        severity: 'medium',
        title: 'سجل SPF غير موجود أو ضعيف',
        points: 5,
        why: 'بدون SPF أي حد يقدر يبعت إيميل باسم نطاقك ويبان إنه منك.',
        steps: [
            'ضيف سجل TXT واحد بس: v=spf1 include:... -all',
            'تأكد إن مفيش أكتر من سجل SPF على النطاق.',
            'اختبر الإرسال بعد التعديل.',
        ],
    },
    {
        code: 'DNS_DMARC_MISSING',
        category: 'email',
        severity: 'medium',
        title: 'سجل DMARC غير موجود أو في وضع المراقبة',
        points: 5,
        why: 'DMARC هو اللي بيخلي SPF وDKIM ملزمين، وبيمنع انتحال اسم الشركة في الإيميلات.',
        steps: [
            'ضيف TXT على _dmarc: v=DMARC1; p=none; rua=mailto:...',
            'راقب التقارير أسبوعين، وبعدها حوّل لـp=quarantine ثم p=reject.',
        ],
    },
];

export const RULES_BY_CODE: Record<string, CheckRule> = Object.fromEntries(RULES.map((rule) => [rule.code, rule]));

export const CATEGORY_POINTS: Record<string, number> = RULES.reduce<Record<string, number>>((acc, rule) => {
    acc[rule.category] = (acc[rule.category] ?? 0) + rule.points;
    return acc;
}, {});
