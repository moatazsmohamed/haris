import {
    created,
    currentUser,
    enforceRateLimit,
    fail,
    ok,
    readJson,
    requireSameOrigin,
} from '@/lib/api';
import { randomToken, sha256 } from '@/lib/auth';
import { publicSite } from '@/lib/dto';
import { checkHost } from '@/lib/validate';
import { getRepo } from '@/lib/repo-provider';
import { VERIFY_METHODS, newVerifyToken } from '@/lib/verify';

type Body = { hostname?: string };

export async function GET(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);
    const repo = await getRepo();
    return ok({ sites: (await repo.listSites(user.id)).map(publicSite) });
}

export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const limited = enforceRateLimit(`site-create:${user.id}`, 20, 60 * 60 * 1000);
    if (limited) return limited;

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const check = checkHost(body.hostname ?? '');
    if (!check.ok) return fail(check.code, 422, check.message);

    const repo = await getRepo();
    const blocked = await repo.findBlockedDomain(check.host);
    if (blocked) return fail('DOMAIN_BLOCKED', 403);
    if (await repo.findSiteByHostname(user.id, check.host)) {
        return fail('SITE_EXISTS', 409, 'الموقع ده مضاف عندك قبل كده.');
    }

    const [plan, existingSites] = await Promise.all([repo.getPlanForUser(user.id), repo.listSites(user.id)]);
    if (existingSites.length >= plan.maxSites) {
        return fail('PLAN_LIMIT', 402, 'وصلت للحد الأقصى من المواقع في باقتك. رقّي الباقة من صفحة الباقات.');
    }

    // التوكن بيترجع للمستخدم مرة واحدة بس؛ الداتايز بتخزن الـhash.
    const token = newVerifyToken(randomToken(24));
    const site = await repo.createSite(user.id, check.host, sha256(token));

    return created({
        site: publicSite(site),
        verification: {
            token,
            methods: VERIFY_METHODS,
            expiresAt: site.verifyExpiresAt ?? null,
        },
    });
}
