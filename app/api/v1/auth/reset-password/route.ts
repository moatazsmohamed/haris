import { clientIp, enforceRateLimit, fail, ok, readJson, requireSameOrigin } from '@/lib/api';
import { hashPassword, sha256 } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

type Body = { token?: string; password?: string };

export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const limited = enforceRateLimit(`reset-password:${clientIp(request)}`, 10, 15 * 60 * 1000);
    if (limited) return limited;

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const password = String(body.password ?? '');
    if (password.length < 8) return fail('PASSWORD_TOO_SHORT', 422);

    const repo = await getRepo();
    const consumed = await repo.consumeEmailToken(sha256(String(body.token ?? '')), 'reset_password');
    if (!consumed) return fail('INVALID_TOKEN', 422, 'الرابط غير صالح أو منتهي أو اتستخدم قبل كده.');

    await repo.updatePassword(consumed.userId, await hashPassword(password));
    // كل الجلسات القديمة بتبطل بعد تغيير كلمة السر.
    await repo.deleteSessionsForUser(consumed.userId);
    return ok({ reset: true });
}
