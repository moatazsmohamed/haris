import { NextResponse } from 'next/server';
import { SESSION_COOKIE, readCookie, sha256 } from './auth';
import { findSessionUser, touchSession } from './store';

/** أدوات مشتركة لكل مسارات /api/v1: شكل واحد للأخطاء، وقارئ جلسة واحد. */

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
    VERIFICATION_FAILED: 'ملف التحقق مش موجود أو المحتوى غلط.',
    SCAN_FAILED: 'الفحص ماقدرش يكمل.',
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

export type AuthUser = { id: string; email: string; emailVerified: boolean };

export async function currentUser(request: Request): Promise<AuthUser | null> {
    const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    if (!token) return null;
    const user = findSessionUser(sha256(token));
    if (!user) return null;
    touchSession(sha256(token));
    return { id: user.id, email: user.email, emailVerified: user.emailVerified };
}
