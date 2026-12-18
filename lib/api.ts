import { NextResponse } from 'next/server';
import { SESSION_COOKIE, readCookie, sha256 } from './auth';
import { getRepo } from './repo-provider';
import { rateLimit } from './rate-limit';

/** أدوات مشتركة لكل مسارات /api/v1: شكل واحد للأخطاء، قارئ جلسة واحد، فحص أصل الطلب، وحدود معدل. */

export type ApiError = { error: { code: string; message: string } };

const MESSAGES: Record<string, string> = {
    UNAUTHORIZED: 'لازم تسجل دخول الأول.',
    INVALID_CREDENTIALS: 'الإيميل أو كلمة السر غلط.',
    EMAIL_TAKEN: 'الإيميل ده متسجل قبل كده.',
    INVALID_EMAIL: 'اكتب إيميل صحيح.',
    PASSWORD_TOO_SHORT: 'كلمة السر لازم ٨ حروف على الأقل.',
    INVALID_JSON: 'الطلب لازم يكون JSON صحيح.',
    INVALID_HOST: 'اكتب اسم نطاق صحيح.',
    SHARED_PLATFORM: 'المنصات المشتركة مش مقبولة، ضيف نطاقك الخاص.',
    SITE_NOT_FOUND: 'الموقع مش موجود.',
    SITE_NOT_VERIFIED: 'الموقع لسه ما اتأكدش إنه بتاعك.',
    SITE_ALREADY_VERIFIED: 'الموقع ده متحقق بالفعل.',
    DOMAIN_BLOCKED: 'النطاق ده في قائمة المنع، والفحص مش مسموح.',
    PLAN_LIMIT: 'وصلت لحد باقتك. رقّي الباقة أو استنى الشهر الجاي.',
    PAYMENT_NOT_CONFIGURED: 'الدفع مش متظبط على السيرفر.',
    VERIFICATION_FAILED: 'التحقق فشل. اتأكد إن التوكن منشور على الموقع وجرب تاني.',
    TOKEN_EXPIRED: 'التوكن انتهت صلاحيته. اطلب توكن جديد.',
    INVALID_METHOD: 'طريقة التحقق مش معروفة.',
    SCAN_FAILED: 'الفحص ماقدرش يكمل.',
    CROSS_ORIGIN: 'الطلب لازم ييجي من نفس الموقع.',
    RATE_LIMITED: 'محاولات كتير في وقت قصير. استنى شوية وجرب تاني.',
    INVALID_TOKEN: 'الرابط غير صالح أو منتهي أو اتستخدم قبل كده.',
    EMAIL_ALREADY_VERIFIED: 'الإيميل متحقق بالفعل.',
    NOT_FOUND: 'المسار مش موجود.',
};

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
    return NextResponse.json(data as object, { status: 200, ...init });
}

export function created<T>(data: T, init?: ResponseInit): NextResponse {
    return NextResponse.json(data as object, { status: 201, ...init });
}

export function fail(code: string, status: number, message?: string): NextResponse<ApiError> {
    return NextResponse.json({ error: { code, message: message ?? MESSAGES[code] ?? code } }, { status });
}

export async function readJson<T>(request: Request): Promise<T | null> {
    try {
        return (await request.json()) as T;
    } catch {
        return null;
    }
}

export function clientIp(request: Request): string {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return request.headers.get('x-real-ip') ?? 'local';
}

/**
 * منع CSRF: الطلبات اللي بتغيّر حاجة ولها كوكي لازم تيجي من نفس الأصل.
 * SameSite=Lax على الكوكي بيغطي أغلب الحالات، وده طبقة تانية صريحة.
 */
export function sameOrigin(request: Request): boolean {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host') ?? new URL(request.url).host;
    if (origin) {
        try {
            return new URL(origin).host === host;
        } catch {
            return false;
        }
    }
    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false;
    return true;
}

export function requireSameOrigin(request: Request): NextResponse | null {
    return sameOrigin(request) ? null : fail('CROSS_ORIGIN', 403);
}

/** بيرجع رد 429 جاهز لو الحد اتعدى، وغير كده null. */
export function enforceRateLimit(key: string, limit: number, windowMs: number): NextResponse | null {
    const result = rateLimit(key, limit, windowMs);
    if (result.ok) return null;
    const response = fail('RATE_LIMITED', 429);
    response.headers.set('retry-after', String(Math.max(1, Math.ceil(result.retryAfterMs / 1000))));
    return response;
}

export type AuthUser = { id: string; email: string; emailVerified: boolean };

export async function currentUser(request: Request): Promise<AuthUser | null> {
    const repo = await getRepo();

    // مفتاح API (Bearer) بيشتغل زي الجلسة بالظبط، ومن غير كوكيز.
    const bearer = request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
    if (bearer) {
        const key = await repo.findApiKeyByHash(sha256(bearer));
        if (!key) return null;
        const user = await repo.findUserById(key.userId);
        if (!user) return null;
        void repo.touchApiKey(key.id);
        return { id: user.id, email: user.email, emailVerified: user.emailVerified };
    }

    const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    if (!token) return null;
    const user = await repo.findSessionUser(sha256(token));
    if (!user) return null;
    return { id: user.id, email: user.email, emailVerified: user.emailVerified };
}
