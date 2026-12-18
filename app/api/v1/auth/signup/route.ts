import { clientIp, created, enforceRateLimit, fail, readJson } from '@/lib/api';
import { hashPassword, isEmailShaped, normalizeEmail } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

type Body = { email?: string; password?: string };

export async function POST(request: Request) {
    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const limited = enforceRateLimit(`signup:${clientIp(request)}`, 20, 60 * 60 * 1000);
    if (limited) return limited;

    const email = normalizeEmail(body.email ?? '');
    const password = String(body.password ?? '');
    if (!isEmailShaped(email)) return fail('INVALID_EMAIL', 422);
    if (password.length < 8) return fail('PASSWORD_TOO_SHORT', 422);
    const repo = await getRepo();
    if (await repo.findUserByEmail(email)) return fail('EMAIL_TAKEN', 409);

    const user = await repo.createUser(email, await hashPassword(password));
    return created({ user: { id: user.id, email: user.email, emailVerified: user.emailVerified } });
}
