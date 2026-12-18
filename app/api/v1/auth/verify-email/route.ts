import { clientIp, enforceRateLimit, fail, ok, readJson, requireSameOrigin } from '@/lib/api';
import { sha256 } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

type Body = { token?: string };

export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const limited = enforceRateLimit(`verify-email:${clientIp(request)}`, 10, 15 * 60 * 1000);
    if (limited) return limited;

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const repo = await getRepo();
    const consumed = await repo.consumeEmailToken(sha256(String(body.token ?? '')), 'verify_email');
    if (!consumed) return fail('INVALID_TOKEN', 422, 'الرابط غير صالح أو منتهي أو اتستخدم قبل كده.');

    await repo.markEmailVerified(consumed.userId);
    return ok({ verified: true });
}
