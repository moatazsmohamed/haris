import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, sha256 } from './auth';
import { getRepo } from './repo-provider';

export interface SessionUser {
    id: string;
    email: string;
    emailVerified: boolean;
    role: 'owner' | 'admin';
}

/** المستخدم الحالي من كوكي الجلسة — للسيرفر كومبوننتس وserver actions. */
export async function getSessionUser(): Promise<SessionUser | null> {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const repo = await getRepo();
    const user = await repo.findSessionUser(sha256(token));
    if (!user) return null;
    return {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
        role: user.role === 'admin' ? 'admin' : 'owner',
    };
}

/**
 * الأدمن: الدور من الداتابيز، أو الإيميل موجود في HARIS_ADMIN_EMAILS.
 * المتغير ده ب bootstrap أول أدمن من غير ما نلمس الداتايز.
 */
export function isAdmin(user: { email: string; role?: string }): boolean {
    if (user.role === 'admin') return true;
    const list = (process.env.HARIS_ADMIN_EMAILS ?? '')
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
    return list.includes(user.email.toLowerCase());
}

/** نفس الحاجة، بس بيحوّل على شاشة الدخول لو مفيش جلسة. */
export async function requireUser(): Promise<SessionUser> {
    const user = await getSessionUser();
    if (!user) redirect('/login');
    return user;
}
