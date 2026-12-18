import { created, currentUser, fail, ok, readJson } from '@/lib/api';
import { randomToken } from '@/lib/auth';
import { checkHost } from '@/lib/validate';
import { createApiSite, findSiteByHostname, listSitesForUser } from '@/lib/store';

type Body = { hostname?: string };

export async function GET(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);
    return ok({ sites: listSitesForUser(user.id) });
}

export async function POST(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const check = checkHost(body.hostname ?? '');
    if (!check.ok) return fail(check.code, 422, check.message);
    if (findSiteByHostname(user.id, check.host)) return fail('SITE_EXISTS', 409, 'الموقع ده مضاف عندك قبل كده.');

    const site = createApiSite(user.id, check.host, randomToken(16));
    return created({ site });
}
