import { currentUser, fail, ok } from '@/lib/api';
import { OWN_HOSTS } from '@/lib/scanner/constants';
import { scanSite } from '@/lib/scanner/scan';
import { getSiteForUser, saveApiScan } from '@/lib/store';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const { id } = await context.params;
    const site = getSiteForUser(user.id, id);
    if (!site) return fail('SITE_NOT_FOUND', 404);
    if (site.status !== 'verified') return fail('SITE_NOT_VERIFIED', 403);

    const result = await scanSite(site.hostname, { ownHosts: [...OWN_HOSTS, site.hostname] });
    if (result.status === 'failed') return fail('SCAN_FAILED', 502, result.error ?? undefined);

    saveApiScan(site, result);
    return ok({ site: { id: site.id, hostname: site.hostname, score: site.score, grade: site.grade }, scan: result });
}
