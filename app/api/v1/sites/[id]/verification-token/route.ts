import { currentUser, enforceRateLimit, fail, ok, requireSameOrigin } from '@/lib/api';
import { randomToken, sha256 } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';
import { VERIFY_METHODS, newVerifyToken } from '@/lib/verify';

/** توكن تحقق جديد — بيترجع مرة واحدة بس، والداتايز بتخزن الـhash. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const { id } = await context.params;
    const repo = await getRepo();
    const site = await repo.getSite(user.id, id);
    if (!site) return fail('SITE_NOT_FOUND', 404);
    if (site.status === 'verified') return fail('SITE_ALREADY_VERIFIED', 409);

    const limited = enforceRateLimit(`verify-token:${site.id}`, 5, 60 * 60 * 1000);
    if (limited) return limited;

    const token = newVerifyToken(randomToken(24));
    await repo.regenerateVerifyToken(site.id, sha256(token));
    return ok({ verification: { token, methods: VERIFY_METHODS, expiresInDays: 7 } });
}
