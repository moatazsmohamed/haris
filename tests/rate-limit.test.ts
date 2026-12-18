import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { rateLimit, resetRateLimit } from '../lib/rate-limit';

beforeEach(() => resetRateLimit());

test('الحد بيتطبق وبيرجع مدة الانتظار', () => {
    const start = 1_000;
    assert.equal(rateLimit('k', 2, 1_000, start).ok, true);
    assert.equal(rateLimit('k', 2, 1_000, start + 100).ok, true);

    const blocked = rateLimit('k', 2, 1_000, start + 200);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfterMs > 0);
});

test('النافذة بتتحرك مع الوقت', () => {
    assert.equal(rateLimit('k2', 1, 1_000, 0).ok, true);
    assert.equal(rateLimit('k2', 1, 1_000, 500).ok, false);
    assert.equal(rateLimit('k2', 1, 1_000, 1_100).ok, true);
});

test('مفاتيح مختلفة مش بيتأثروا ببعض', () => {
    assert.equal(rateLimit('a', 1, 1_000, 0).ok, true);
    assert.equal(rateLimit('b', 1, 1_000, 0).ok, true);
    assert.equal(rateLimit('a', 1, 1_000, 0).ok, false);
});
