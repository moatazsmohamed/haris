import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    checkoutReference,
    computePaymobHmac,
    parseCheckoutReference,
    paymobHmacPayload,
    verifyPaymobHmac,
} from '../lib/paymob';

const transaction: Record<string, unknown> = {
    amount_cents: 19900,
    created_at: '2026-12-18T10:00:00.000000',
    currency: 'EGP',
    error_occured: false,
    has_parent_transaction: false,
    id: 123456,
    integration_id: 42,
    is_3d_secure: true,
    is_auth: false,
    is_capture: false,
    is_refunded: false,
    is_standalone_payment: true,
    is_voided: false,
    order: { id: 777 },
    owner: 555,
    pending: false,
    source_data: { pan: 2346, sub_type: 'MasterCard', type: 'card' },
    success: true,
};

test('حمولة الـHMAC بترتيب Paymob الموثق', () => {
    const payload = paymobHmacPayload(transaction);
    assert.ok(payload.startsWith('199002026-12-18T10:00:00.000000EGPfalsefalse12345642'));
    assert.ok(payload.endsWith('false2346MasterCardcardtrue'));
    assert.ok(payload.indexOf('777') < payload.indexOf('555'), 'order.id قبل owner');
});

test('التوقيع بيتحسب ويتحقق، وأي تغيير بيبطله', () => {
    const secret = 'test-secret';
    const hmac = computePaymobHmac(transaction, secret);
    assert.match(hmac, /^[0-9a-f]{128}$/);
    assert.equal(verifyPaymobHmac(transaction, hmac, secret), true);
    assert.equal(verifyPaymobHmac(transaction, hmac, 'other-secret'), false);
    assert.equal(verifyPaymobHmac({ ...transaction, amount_cents: 1 }, hmac, secret), false);
    assert.equal(verifyPaymobHmac(transaction, 'zz', secret), false);
});

test('مرجع الدفع بيرجع لصاحبه والباقة', () => {
    const reference = checkoutReference('usr_123', 'monthly');
    assert.equal(reference, 'usr_123|monthly');
    assert.deepEqual(parseCheckoutReference(reference), { userId: 'usr_123', planCode: 'monthly' });
    assert.equal(parseCheckoutReference('nonsense'), null);
});
