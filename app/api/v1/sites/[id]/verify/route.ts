import { currentUser, fail, ok } from '@/lib/api';
import { getSiteForUser, markSiteVerified } from '@/lib/store';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const { id } = await context.params;
    const site = getSiteForUser(user.id, id);
    if (!site) return fail('SITE_NOT_FOUND', 404);
    if (site.status === 'verified') return ok({ site });

    const { verifyOwnership } = await import('@/lib/verify');
    const result = await verifyOwnership(site.hostname, site.verificationToken);
    if (!result.ok) return fail('VERIFICATION_FAILED', 422, result.message);

    markSiteVerified(site);
    return ok({ site });
}
