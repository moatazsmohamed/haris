import { currentUser, enforceRateLimit, fail, ok, readJson, requireSameOrigin } from '@/lib/api';
import { publicSite } from '@/lib/dto';
import { getRepo } from '@/lib/repo-provider';
import { isVerifyMethod, verifyOwnership } from '@/lib/verify';

type Body = { method?: string };

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const { id } = await context.params;
    const body = (await readJson<Body>(request)) ?? {};
    const method = body.method ?? 'html_file';
    if (!isVerifyMethod(method)) return fail('INVALID_METHOD', 422);

    const repo = await getRepo();
    const site = await repo.getSite(user.id, id);
    if (!site) return fail('SITE_NOT_FOUND', 404);
    if (site.status === 'verified') return ok({ site: publicSite(site), method });

    const limited = enforceRateLimit(`verify:${site.id}`, 10, 60 * 60 * 1000);
    if (limited) return limited;

    if (site.verifyExpiresAt && new Date(site.verifyExpiresAt).getTime() <= Date.now()) {
        return fail('TOKEN_EXPIRED', 410);
    }

    const result = await verifyOwnership(site.hostname, site.verificationToken, method);
    await repo.recordVerification(site.id, method, result.ok ? 'pass' : 'fail', result.ok ? result.evidence : { message: result.message });

    if (!result.ok) return fail('VERIFICATION_FAILED', 422, result.message);

    await repo.markSiteVerified(site.id, method);
    const updated = await repo.getSite(user.id, id);
    return ok({ site: publicSite(updated ?? site), method });
}
