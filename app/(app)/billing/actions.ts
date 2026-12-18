'use server';

import { redirect } from 'next/navigation';
import { isPlanCode, PLANS } from '@/lib/plans';
import { checkoutReference } from '@/lib/paymob';
import { requireUser } from '@/lib/session';

/**
 * بدء الدفع: لو مفاتيح Paymob متظبطة، بننشئ Intention ونحوّل لصفحة الدفع الموحدة.
 * من غير مفاتيح، بنرجع لصفحة الباقات برسالة واضحة.
 */
export async function startCheckout(formData: FormData) {
    const user = await requireUser();
    const planCode = String(formData.get('plan') ?? '');
    if (!isPlanCode(planCode) || planCode === 'free') redirect('/billing');

    const secret = process.env.PAYMOB_SECRET_KEY;
    const publicKey = process.env.PAYMOB_PUBLIC_KEY;
    const integration = process.env.PAYMOB_INTEGRATION_ID;
    if (!secret || !publicKey || !integration) redirect('/billing?notice=payment-not-configured');

    const appUrl = process.env.HARIS_APP_URL ?? 'http://localhost:3000';
    const plan = PLANS[planCode];
    const amount = plan.priceEgp * 100;

    let checkoutUrl: string | null = null;
    try {
        const response = await fetch('https://accept.paymob.com/v1/intention/', {
            method: 'POST',
            headers: { authorization: `Token ${secret}`, 'content-type': 'application/json' },
            body: JSON.stringify({
                amount,
                currency: 'EGP',
                payment_methods: [Number(integration)],
                items: [{ name: `حارس ${plan.nameAr}`, amount, quantity: 1 }],
                billing_data: {
                    first_name: 'Haris',
                    last_name: 'User',
                    email: user.email,
                    phone_number: '+201000000000',
                    country: 'EG',
                    city: 'Cairo',
                    street: 'NA',
                    building: 'NA',
                    floor: 'NA',
                    apartment: 'NA',
                    state: 'NA',
                },
                customer: { first_name: 'Haris', last_name: 'User', email: user.email },
                special_reference: checkoutReference(user.id, planCode),
                notification_url: `${appUrl}/api/v1/billing/paymob/webhook`,
                redirection_url: `${appUrl}/billing?notice=checkout-done`,
            }),
            signal: AbortSignal.timeout(15_000),
        });
        const data = (await response.json().catch(() => null)) as { client_secret?: string } | null;
        if (response.ok && data?.client_secret) {
            checkoutUrl = `https://accept.paymob.com/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`;
        }
    } catch {
        checkoutUrl = null;
    }

    if (!checkoutUrl) redirect('/billing?notice=checkout-failed');
    redirect(checkoutUrl);
}
