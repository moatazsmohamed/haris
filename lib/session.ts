import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, sha256 } from './auth';
import { getRepo } from './repo-provider';

export interface SessionUser {
    id: string;
    email: string;
    emailVerified: boolean;
}

/** المستخدم الحالي من كوكي الجلسة — للسيرفر كومبوننتس وserver actions. */
export async function getSessionUser(): Promise<SessionUser | null> {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const repo = await getRepo();
    const user = await repo.findSessionUser(sha256(token));
    if (!user) return null;
    return { id: user.id, email: user.email, emailVerified: user.emailVerified };
}

/** نفس الحاجة، بس بيحوّل على شاشة الدخول لو مفيش جلسة. */
export async function requireUser(): Promise<SessionUser> {
    const user = await getSessionUser();
    if (!user) redirect('/login');
    return user;
}
