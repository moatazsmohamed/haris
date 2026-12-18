import { created, currentUser, enforceRateLimit, fail, ok, readJson, requireSameOrigin } from '@/lib/api';
import { randomToken, sha256 } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

type Body = { name?: string };

export async function GET(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);
    const repo = await getRepo();
    return ok({ keys: await repo.listApiKeys(user.id) });
}

export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const limited = enforceRateLimit(`api-key:${user.id}`, 10, 60 * 60 * 1000);
    if (limited) return limited;

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const name = String(body.name ?? '').trim().slice(0, 60) || 'مفتاح بدون اسم';
    const prefix = randomToken(6).slice(0, 8);
    const key = `haris_${prefix}_${randomToken(24)}`;

    const repo = await getRepo();
    const apiKey = await repo.createApiKey(user.id, name, prefix, sha256(key), ['read']);

    // المفتاح الكامل بيترجع مرة واحدة بس؛ الداتابيز فيها الـhash.
    return created({ apiKey, key });
}
