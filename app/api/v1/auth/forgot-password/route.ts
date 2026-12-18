import { clientIp, enforceRateLimit, fail, ok, readJson, requireSameOrigin } from '@/lib/api';
import { EMAIL_TOKEN_TTL_MS, normalizeEmail, randomToken, sha256 } from '@/lib/auth';
import { appUrl, resetMail, sendMail } from '@/lib/mailer';
import { getRepo } from '@/lib/repo-provider';

type Body = { email?: string };

/** نفس الرد دائمًا: مش بنقول إذا كان الإيميل متسجل ولا لأ. */
export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const email = normalizeEmail(body.email ?? '');
    const limited = enforceRateLimit(`forgot:${clientIp(request)}:${email}`, 5, 15 * 60 * 1000);
    if (limited) return limited;

    const repo = await getRepo();
    const user = await repo.findUserByEmail(email);
    if (user) {
        const token = randomToken(32);
        await repo.createEmailToken(sha256(token), user.id, 'reset_password', EMAIL_TOKEN_TTL_MS);
        const link = `${appUrl(request)}/reset-password?token=${encodeURIComponent(token)}`;
        await sendMail({ to: user.email, ...resetMail(link) }).catch(() => undefined);
    }

    return ok({ sent: true });
}
