import { NextResponse } from 'next/server';
import { clientIp, enforceRateLimit, fail, readJson } from '@/lib/api';
import { SESSION_TTL_MS, normalizeEmail, randomToken, sessionCookie, sha256, verifyPassword } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

type Body = { email?: string; password?: string };

export async function POST(request: Request) {
    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const email = normalizeEmail(body.email ?? '');
    const limited = enforceRateLimit(`login:${clientIp(request)}:${email}`, 10, 15 * 60 * 1000);
    if (limited) return limited;

    const repo = await getRepo();
    const user = await repo.findUserByEmail(email);
    const passwordOk = user ? await verifyPassword(String(body.password ?? ''), user.passwordHash) : false;
    if (!user || !passwordOk) return fail('INVALID_CREDENTIALS', 401);

    const token = randomToken();
    await repo.createSession(sha256(token), user.id, SESSION_TTL_MS);
    const response = NextResponse.json({ user: { id: user.id, email: user.email, emailVerified: user.emailVerified } });
    response.headers.append('set-cookie', sessionCookie(token, process.env.NODE_ENV === 'production'));
    return response;
}
