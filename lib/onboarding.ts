/** Browser-safe presentation helpers only. No secrets, networking or scanner logic. */
export type VerificationMethod = 'dns_txt' | 'html_file' | 'meta_tag';
type SiteStatus = 'pending_verification' | 'verified';

export function verificationStage(status?: SiteStatus): 'url' | 'verify' | 'done' {
    return status === 'verified' ? 'done' : status === 'pending_verification' ? 'verify' : 'url';
}

export function verificationTokenExpired(expiresAt: string | undefined, nowMs = Date.now()): boolean {
    if (!expiresAt) return false;
    const time = Date.parse(expiresAt);
    return Number.isFinite(time) && time <= nowMs;
}

type VerificationInstruction = {
    label: string;
    location: string;
    steps: string[];
    value: string | null;
};

/**
 * Ownership proof contents exactly match the existing verification protocol:
 * DNS and file take the full prefix; meta content takes the base64url suffix.
 * Missing values mean the existing proof may already be published, not a new token.
 */
export function getVerificationInstruction(host: string, method: VerificationMethod, token: string | null): VerificationInstruction {
    const domain = host || 'example.com';
    // Only an API-issued proof in the known alphabet may become a copyable value.
    const candidate = token?.match(/^haris-verify=([A-Za-z0-9_-]{1,128})$/);
    const match = candidate && candidate[0] === token ? candidate : null;
    const full = match ? match[0] : null;
    if (method === 'dns_txt') {
        return {
            label: 'إثبات الملكية بسجل DNS من نوع TXT',
            location: `_haris.${domain}`,
            steps: [
                'افتح إعدادات DNS عند مزوّد النطاق.',
                'أضف سجل TXT بالاسم الموضّح والقيمة المخصصة للتأكيد. بعض اللوحات تضيف اسم النطاق تلقائيًا؛ راجع الاسم الكامل الظاهر.',
                'احفظ السجل واستنى انتشاره. ممكن يستغرق من دقايق لساعات، وبعدها اضغط تحقق.',
            ],
            value: full,
        };
    }
    if (method === 'html_file') {
        return {
            label: 'إثبات الملكية بملف نصي',
            location: `https://${domain}/.well-known/haris-verify.txt`,
            steps: [
                'أنشئ ملفًا نصيًا باسم haris-verify.txt داخل مجلد .well-known في المسار العام لموقعك.',
                'حط القيمة المخصصة في الملف كنص فقط، بدون كود HTML أو نص إضافي.',
                'انشر الملف وتأكد إنه متاح على العنوان الموضّح، وبعدها اضغط تحقق.',
            ],
            value: full,
        };
    }
    return {
        label: 'إثبات الملكية بوسم meta',
        location: `https://${domain}/ → <head>`,
        steps: [
            'افتح قالب الصفحة الرئيسية أو إعدادات إضافة وسوم meta في منصتك.',
            'ضيف الوسم المخصص داخل head، وسيب الوسم موجود لحد ما التحقق ينجح.',
            'انشر التعديل على موقعك وبعدها اضغط تحقق.',
        ],
        value: match ? `<meta name="haris-verify" content="${match[1]}">` : null,
    };
}

export function verificationFailure(status: number, data: unknown): { expired: boolean; message: string } {
    const error = data && typeof data === 'object' && 'error' in data
        ? (data as { error?: { code?: unknown; message?: unknown } }).error : undefined;
    if (status === 410 || error?.code === 'TOKEN_EXPIRED') {
        return { expired: true, message: 'قيمة الإثبات انتهت صلاحيتها. اطلب قيمة جديدة وانشرها على موقعك.' };
    }
    if (status === 429 || error?.code === 'RATE_LIMITED') {
        return { expired: false, message: 'وصلت لحد محاولات التحقق. استنى شوية، ومش محتاج تجدّد القيمة بسبب ده.' };
    }
    if (status === 0) {
        return { expired: false, message: 'الاتصال انقطع. تأكد من حالة الموقع وحاول تاني؛ مش لازم تطلب قيمة جديدة.' };
    }
    return {
        expired: false,
        message: typeof error?.message === 'string' && error.message ? error.message : 'التحقق ماكملش. راجع طريقة الإثبات وجرب تاني.',
    };
}
