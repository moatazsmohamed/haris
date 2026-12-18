import { created, currentUser, fail, ok, readJson } from '@/lib/api';
import { randomToken } from '@/lib/auth';
import { checkHost } from '@/lib/validate';
import { getRepo } from '@/lib/repo-provider';

type Body = { hostname?: string };

export async function GET(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);
    const repo = await getRepo();
    return ok({ sites: await repo.listSites(user.id) });
}

export async function POST(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const check = checkHost(body.hostname ?? '');
    if (!check.ok) return fail(check.code, 422, check.message);
    const repo = await getRepo();
    if (await repo.findSiteByHostname(user.id, check.host)) return fail('SITE_EXISTS', 409, 'الموقع ده مضاف عندك قبل كده.');

    const site = await repo.createSite(user.id, check.host, randomToken(16));
    return created({ site });
}
