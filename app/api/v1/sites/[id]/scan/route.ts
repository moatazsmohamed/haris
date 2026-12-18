import { currentUser, enforceRateLimit, fail, ok, requireSameOrigin } from '@/lib/api';
import { OWN_HOSTS } from '@/lib/scanner/constants';
import { scanSite } from '@/lib/scanner/scan';
import { getRepo } from '@/lib/repo-provider';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const { id } = await context.params;
    const repo = await getRepo();
    const site = await repo.getSite(user.id, id);
    if (!site) return fail('SITE_NOT_FOUND', 404);
    if (site.status !== 'verified') return fail('SITE_NOT_VERIFIED', 403);

    // الفحص نفسه غالي: حد أقصى ١٠ في الساعة لكل موقع.
    const limited = enforceRateLimit(`scan:${site.id}`, 10, 60 * 60 * 1000);
    if (limited) return limited;

    const [plan, used] = await Promise.all([repo.getPlanForUser(user.id), repo.getUsage(user.id, 'scan')]);
    if (used >= plan.scansPerMonth) {
        return fail('PLAN_LIMIT', 429, 'خلصت حصة الفحوصات الشهرية. رقّي الباقة أو استنى الشهر الجاي.');
    }

    const blocked = await repo.findBlockedDomain(site.hostname);
    if (blocked) return fail('DOMAIN_BLOCKED', 403);
    const blocklist = (await repo.listBlocklist()).map((item) => item.domain);

    const result = await scanSite(site.hostname, { ownHosts: [...OWN_HOSTS, site.hostname], blocklist });
    if (result.status === 'failed') return fail('SCAN_FAILED', 502, result.error ?? undefined);

    await repo.saveScan(site.id, result);
    await repo.incrementUsage(user.id, 'scan');
    return ok({
        site: { id: site.id, hostname: site.hostname, score: result.score, grade: result.grade },
        scan: result,
    });
}
