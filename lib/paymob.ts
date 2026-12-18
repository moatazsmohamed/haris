import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * تكامل Paymob: التحقق من توقيع الـwebhook (HMAC-SHA512) واستخراج مرجع الدفع.
 * المفاتيح كلها من متغيرات البيئة، ومفيش أي مفتاح في الكود.
 */

// ترتيب الحقول اللي Paymob بيحسب عليها الـHMAC (موثق عندهم) — الترتيب مهم حرفيًا.
const HMAC_FIELDS = [
    'amount_cents',
    'created_at',
    'currency',
    'error_occured',
    'has_parent_transaction',
    'id',
    'integration_id',
    'is_3d_secure',
    'is_auth',
    'is_capture',
    'is_refunded',
    'is_standalone_payment',
    'is_voided',
    'order.id',
    'owner',
    'pending',
    'source_data.pan',
    'source_data.sub_type',
    'source_data.type',
    'success',
] as const;

function getPath(source: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((value, key) => {
        if (value && typeof value === 'object' && key in value) {
            return (value as Record<string, unknown>)[key];
        }
        return undefined;
    }, source);
}

export function paymobHmacPayload(transaction: Record<string, unknown>): string {
    return HMAC_FIELDS.map((field) => {
        const value = getPath(transaction, field);
        if (typeof value === 'boolean') return value ? 'true' : 'false';
        return value === null || value === undefined ? '' : String(value);
    }).join('');
}

export function computePaymobHmac(transaction: Record<string, unknown>, secret: string): string {
    return createHmac('sha512', secret).update(paymobHmacPayload(transaction)).digest('hex');
}

export function verifyPaymobHmac(transaction: Record<string, unknown>, hmac: string, secret: string): boolean {
    const expected = computePaymobHmac(transaction, secret);
    const given = Buffer.from(hmac.toLowerCase(), 'hex');
    const computed = Buffer.from(expected, 'hex');
    return given.length === computed.length && timingSafeEqual(given, computed);
}

export function checkoutReference(userId: string, planCode: string): string {
    return `${userId}|${planCode}`;
}

export function parseCheckoutReference(reference: string): { userId: string; planCode: string } | null {
    const [userId, planCode] = reference.split('|');
    if (!userId || !planCode) return null;
    return { userId, planCode };
}
