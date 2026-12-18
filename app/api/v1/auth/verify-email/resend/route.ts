import { currentUser, enforceRateLimit, fail, ok, requireSameOrigin } from '@/lib/api';
import { EMAIL_TOKEN_TTL_MS, randomToken, sha256 } from '@/lib/auth';
import { appUrl, sendMail, verificationMail } from '@/lib/mailer';
import { getRepo } from '@/lib/repo-provider';

export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);
    if (user.emailVerified) return fail('EMAIL_ALREADY_VERIFIED', 409);

    const limited = enforceRateLimit(`verify-resend:${user.id}`, 3, 60 * 60 * 1000);
    if (limited) return limited;

    const repo = await getRepo();
    const token = randomToken(32);
    await repo.createEmailToken(sha256(token), user.id, 'verify_email', EMAIL_TOKEN_TTL_MS);
    const link = `${appUrl(request)}/verify-email?token=${encodeURIComponent(token)}`;
    const result = await sendMail({ to: user.email, ...verificationMail(link) });

    return ok({ sent: true, delivered: result.delivered, provider: result.provider });
}
