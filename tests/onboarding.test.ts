import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getVerificationInstruction, verificationStage, verificationTokenExpired, verificationFailure } from '../lib/onboarding';

test('resume state is based on ownership status, never on a copied token', () => {
    assert.equal(verificationStage(), 'url');
    assert.equal(verificationStage('pending_verification'), 'verify');
    assert.equal(verificationStage('verified'), 'done');
});

test('verification instructions match the existing three ownership proof formats', () => {
    const token = 'haris-verify=example_Proof-123';
    const dns = getVerificationInstruction('example.com', 'dns_txt', token);
    const file = getVerificationInstruction('example.com', 'html_file', token);
    const meta = getVerificationInstruction('example.com', 'meta_tag', token);
    assert.equal(dns.location, '_haris.example.com');
    assert.equal(dns.value, token);
    assert.equal(file.location, 'https://example.com/.well-known/haris-verify.txt');
    assert.equal(file.value, token);
    assert.equal(meta.value, '<meta name="haris-verify" content="example_Proof-123">');
    assert.ok([dns, file, meta].every((entry) => entry.steps.length === 3));
});

test('resuming without a token cannot fabricate or expose a proof value', () => {
    for (const method of ['dns_txt', 'html_file', 'meta_tag'] as const) {
        assert.equal(getVerificationInstruction('example.com', method, null).value, null);
        assert.equal(getVerificationInstruction('example.com', method, 'invalid').value, null);
        assert.equal(getVerificationInstruction('example.com', method, 'haris-verify=bad"value').value, null);
    }
});

test('verification expiry is explicit, with unknown dates treated as unknown', () => {
    const now = Date.parse('2026-12-28T00:00:00Z');
    assert.equal(verificationTokenExpired('2026-12-28T00:00:00Z', now), true);
    assert.equal(verificationTokenExpired('2026-12-27T00:00:00Z', now), true);
    assert.equal(verificationTokenExpired('2026-12-29T00:00:00Z', now), false);
    assert.equal(verificationTokenExpired(undefined, now), false);
    assert.equal(verificationTokenExpired('malformed', now), false);
});

test('expiry, rate limit, transport failure and server explanation stay distinct', () => {
    assert.equal(verificationFailure(410, null).expired, true);
    assert.equal(verificationFailure(422, { error: { code: 'TOKEN_EXPIRED' } }).expired, true);
    assert.match(verificationFailure(429, null).message, /حد محاولات/);
    assert.equal(verificationFailure(429, null).expired, false);
    assert.match(verificationFailure(0, null).message, /الاتصال انقطع/);
    assert.deepEqual(verificationFailure(422, { error: { message: 'الإثبات لسه مش منشور' } }), {
        expired: false, message: 'الإثبات لسه مش منشور',
    });
});
