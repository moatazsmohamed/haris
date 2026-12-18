import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeScore, gradeFor, CAPS } from '../lib/scanner/score';
import type { CategoryScore, Finding } from '../lib/scanner/types';
import { RULES } from '../lib/scanner/rules';

function categories(overrides: Partial<CategoryScore>[] = []): CategoryScore[] {
    const base: CategoryScore[] = [
        { category: 'tls', status: 'pass', awarded: 25, max: 25 },
        { category: 'headers', status: 'pass', awarded: 30, max: 30 },
        { category: 'cookies', status: 'pass', awarded: 20, max: 20 },
        { category: 'versions', status: 'pass', awarded: 15, max: 15 },
        { category: 'email', status: 'pass', awarded: 10, max: 10 },
    ];
    return base.map((item, index) => ({ ...item, ...(overrides[index] ?? {}) }));
}

function finding(code: string): Finding {
    const rule = RULES.find((item) => item.code === code);
    if (!rule) throw new Error(`unknown rule ${code}`);
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail: {}, evidence: {} };
}

test('الدرجة الكاملة بتطلع 100 وA', () => {
    const result = computeScore(categories(), []);
    assert.equal(result.score, 100);
    assert.equal(result.grade, 'A');
    assert.equal(result.cappedBy, null);
});

test('التقييمات على الحدود', () => {
    assert.equal(gradeFor(90), 'A');
    assert.equal(gradeFor(89), 'B');
    assert.equal(gradeFor(75), 'B');
    assert.equal(gradeFor(74), 'C');
    assert.equal(gradeFor(60), 'C');
    assert.equal(gradeFor(59), 'D');
    assert.equal(gradeFor(40), 'D');
    assert.equal(gradeFor(39), 'F');
});

test('شهادة غير صالحة بتسقّف الدرجة على 39', () => {
    const result = computeScore(categories([{ awarded: 0 }, { awarded: 30 }]), [finding('TLS_CERT_INVALID')]);
    assert.equal(result.score, 39);
    assert.equal(result.grade, 'F');
    assert.equal(result.cappedBy, 'TLS_CERT_INVALID');
});

test('كوكي بدون Secure بيسقّف الدرجة على 59', () => {
    const result = computeScore(categories(), [finding('COOKIE_NOT_SECURE')]);
    assert.equal(result.score, 59);
    assert.equal(result.cappedBy, 'COOKIE_NOT_SECURE');
});

test('مفيش تحويل https بيسقّف الدرجة على 74', () => {
    const result = computeScore(categories(), [finding('REDIRECT_HTTPS_MISSING')]);
    assert.equal(result.score, 74);
    assert.equal(result.cappedBy, 'REDIRECT_HTTPS_MISSING');
});

test('أشد سقف هو اللي بيتطبق', () => {
    const result = computeScore(categories(), [finding('COOKIE_NOT_SECURE'), finding('TLS_CERT_INVALID')]);
    assert.equal(result.score, 39);
});

test('فئة فاشلة بتطلع من المقام مش بتتحسب صفر', () => {
    const result = computeScore(
        categories([{}, {}, { status: 'error', awarded: 0 }, {}, {}]),
        [],
    );
    // 80 نقطة من 80 مقاسة = 100
    assert.equal(result.score, 100);
    assert.equal(result.provisional, false);
});

test('أقل من أربع فئات = درجة مبدئية', () => {
    const result = computeScore(
        [
            { category: 'tls', status: 'pass', awarded: 25, max: 25 },
            { category: 'headers', status: 'error', awarded: 0, max: 30 },
            { category: 'cookies', status: 'error', awarded: 0, max: 20 },
            { category: 'versions', status: 'error', awarded: 0, max: 15 },
            { category: 'email', status: 'pass', awarded: 10, max: 10 },
        ],
        [],
    );
    assert.equal(result.provisional, true);
    assert.equal(result.score, 100);
});

test('مفيش أي فئة مقاسة = مفيش درجة', () => {
    const result = computeScore(
        [{ category: 'tls', status: 'error', awarded: 0, max: 25 }],
        [],
    );
    assert.equal(result.score, null);
    assert.equal(result.grade, null);
});

test('كل السقوف معرّفة بأكواد موجودة في القواعد', () => {
    for (const cap of CAPS) {
        assert.ok(RULES.some((rule) => rule.code === cap.code), `سقف بلا قاعدة: ${cap.code}`);
    }
});
