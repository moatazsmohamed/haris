import { clientIp, created, enforceRateLimit, fail, readJson } from '@/lib/api';
import { EMAIL_TOKEN_TTL_MS, hashPassword, isEmailShaped, normalizeEmail } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

type Body = { email?: string; password?: string };

export async function POST(request: Request) {
    const body = await readJson<Body>(request);
    if (!body) return fail('INVALID_JSON', 400);

    const limited = enforceRateLimit(`signup:${clientIp(request)}`, 20, 60 * 60 * 1000);
    if (limited) return limited;

    const email = normalizeEmail(body.email ?? '');
    const password = String(body.password ?? '');
    if (!isEmailShaped(email)) return fail('INVALID_EMAIL', 422);
    if (password.length < 8) return fail('PASSWORD_TOO_SHORT', 422);
    const repo = await getRepo();
    if (await repo.findUserByEmail(email)) return fail('EMAIL_TAKEN', 409);

    const user = await repo.createUser(email, await hashPassword(password));

    // إيميل التحقق: بيتولد توكن عشوائي، الداتابيز بتخزن الـhash، والمستخدم بياخد الرابط.
    let emailSent = false;
    try {
        const { randomToken, sha256 } = await import('@/lib/auth');
        const { appUrl, sendMail, verificationMail } = await import('@/lib/mailer');
        const token = randomToken(32);
        await repo.createEmailToken(sha256(token), user.id, 'verify_email', EMAIL_TOKEN_TTL_MS);
        const link = `${appUrl(request)}/verify-email?token=${encodeURIComponent(token)}`;
        await sendMail({ to: user.email, ...verificationMail(link) });
        emailSent = true;
    } catch {
        // فشل الإرسال مش بيفشّل إنشاء الحساب؛ فيه إعادة إرسال من الداشبورد.
    }

    return created({ user: { id: user.id, email: user.email, emailVerified: user.emailVerified }, emailSent });
}
