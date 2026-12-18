import { fail, ok, readJson } from '@/lib/api';
import { isPlanCode, periodEndFor } from '@/lib/plans';
import { parseCheckoutReference, verifyPaymobHmac } from '@/lib/paymob';
import { getRepo } from '@/lib/repo-provider';

type PaymobCallback = { type?: string; obj?: Record<string, unknown> };

/**
 * Webhook من Paymob بعد أي عملية دفع: بنتحقق من التوقيع، ولو العملية ناجحة بنفعّل الباقة.
 * مفيش مفتاح في الكود: PAYMOB_HMAC_SECRET من البيئة، ولو مش موجود المسار بيرفض.
 */
export async function POST(request: Request) {
    const secret = process.env.PAYMOB_HMAC_SECRET;
    if (!secret) return fail('PAYMENT_NOT_CONFIGURED', 503);

    const hmac = new URL(request.url).searchParams.get('hmac') ?? request.headers.get('x-hmac') ?? '';
    const body = await readJson<PaymobCallback>(request);
    if (!body?.obj) return fail('INVALID_JSON', 400);

    if (!hmac || !verifyPaymobHmac(body.obj, hmac, secret)) {
        return fail('UNAUTHORIZED', 401, 'توقيع الـwebhook غلط.');
    }

    const transaction = body.obj;
    const success = transaction.success === true || transaction.success === 'true';
    const pending = transaction.pending === true || transaction.pending === 'true';

    if (success && !pending) {
        const order = transaction.order as Record<string, unknown> | undefined;
        const reference = String(order?.merchant_order_id ?? transaction.special_reference ?? '');
        const parsed = parseCheckoutReference(reference);
        if (parsed && isPlanCode(parsed.planCode) && parsed.planCode !== 'free') {
            const repo = await getRepo();
            await repo.activateSubscription(
                parsed.userId,
                parsed.planCode,
                String(transaction.id ?? ''),
                periodEndFor(parsed.planCode).toISOString(),
            );
        }
    }

    return ok({ received: true });
}
