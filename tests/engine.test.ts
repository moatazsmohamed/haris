import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeHeaders } from '../lib/scanner/headers';
import { analyzeCookies, parseCookies } from '../lib/scanner/cookies';
import { analyzeSpf, analyzeDmarc } from '../lib/scanner/dns';
import { detectVersions, analyzeVersions } from '../lib/scanner/versions';

const GOOD_HEADERS = {
    'content-security-policy': "default-src 'self'; script-src 'self'; frame-ancestors 'self'",
    'strict-transport-security': 'max-age=31536000; includeSubDomains',
    'x-frame-options': 'SAMEORIGIN',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=()',
};

test('هيدرز كاملة بتاخد 30 من 30', () => {
    const result = analyzeHeaders(GOOD_HEADERS);
    assert.equal(result.awarded, 30);
    assert.equal(result.findings.length, 0);
});

test('هيدرز فاضية بتاخد صفر وست نتائج', () => {
    const result = analyzeHeaders({});
    assert.equal(result.awarded, 0);
    assert.equal(result.findings.length, 6);
});

test('CSP فيها unsafe-inline بتاخد 3 بس', () => {
    const result = analyzeHeaders({
        ...GOOD_HEADERS,
        'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'",
    });
    // 3 بدل 8 في CSP، والباقي كامل
    assert.equal(result.awarded, 25);
    assert.ok(result.findings.some((finding) => finding.code === 'HDR_CSP_MISSING'));
});

test('HSTS من غير includeSubDomains بتاخد 4 من 6', () => {
    const result = analyzeHeaders({
        ...GOOD_HEADERS,
        'strict-transport-security': 'max-age=31536000',
    });
    assert.equal(result.awarded, 28);
});

test('frame-ancestors في CSP بتغني عن X-Frame-Options', () => {
    const rest: Record<string, string> = { ...GOOD_HEADERS };
    delete rest['x-frame-options'];
    const result = analyzeHeaders(rest);
    assert.equal(result.awarded, 30);
});

test('كوكيز كاملة بتاخد 20', () => {
    const result = analyzeCookies([
        'sid=abc; Path=/; Secure; HttpOnly; SameSite=Lax',
        'theme=dark; Path=/; Secure; SameSite=Strict; Max-Age=31536000',
    ]);
    assert.equal(result.awarded, 20);
    assert.equal(result.findings.length, 0);
});

test('موقع بلا كوكيز بياخد 20 من غير نتائج', () => {
    const result = analyzeCookies([]);
    assert.equal(result.awarded, 20);
    assert.equal(result.total, 0);
});

test('كوكي جلسة بدون Secure وHttpOnly بيدفع النقاط', () => {
    const result = analyzeCookies(['sid=abc; Path=/; SameSite=None']);
    assert.ok(result.awarded < 20);
    const codes = result.findings.map((finding) => finding.code);
    assert.ok(codes.includes('COOKIE_NOT_SECURE'));
    assert.ok(codes.includes('COOKIE_NOT_HTTPONLY'));
    assert.ok(codes.includes('COOKIE_SAMESITE_WEAK'));
});

test('قيمة الكوكي ما بتتخزنش', () => {
    const [cookie] = parseCookies(['sid=SUPER-SECRET-VALUE; Secure; HttpOnly']);
    assert.equal(cookie.name, 'sid');
    assert.equal(JSON.stringify(cookie).includes('SUPER-SECRET-VALUE'), false);
});

test('SPF صحيح بياخد 5، وناقص صفر', () => {
    assert.equal(analyzeSpf(['v=spf1 include:_spf.google.com -all']).awarded, 5);
    assert.equal(analyzeSpf([]).awarded, 0);
    assert.equal(analyzeSpf(['v=spf1 a mx ~all']).awarded, 4);
});

test('أكتر من سجل SPF = صفر', () => {
    const result = analyzeSpf(['v=spf1 -all', 'v=spf1 include:x -all']);
    assert.equal(result.awarded, 0);
    assert.equal(result.finding?.detail.issue, 'multiple');
});

test('DMARC: reject كامل، none مراقبة بس', () => {
    assert.equal(analyzeDmarc(['v=DMARC1; p=reject; rua=mailto:a@b.com']).awarded, 5);
    assert.equal(analyzeDmarc(['v=DMARC1; p=none']).awarded, 2);
    assert.equal(analyzeDmarc([]).awarded, 0);
});

test('مكتبة قديمة بتتقال من غير ذكر CVE', () => {
    const scan = detectVersions({}, '<script src="/assets/jquery-1.12.4.min.js"></script>');
    assert.equal(scan.libraries.length, 1);
    assert.equal(scan.libraries[0].outdated, true);
    const analysis = analyzeVersions(scan);
    assert.ok(analysis.findings.some((finding) => finding.code === 'VER_LIBRARY_OUTDATED'));
    assert.ok(analysis.findings.every((finding) => !JSON.stringify(finding).includes('CVE-')));
});

test('لافتة سيرفر بإصدار بتتسجل، واللافتة العامة لأ', () => {
    assert.equal(analyzeVersions({ server: 'nginx/1.24.0', poweredBy: null, libraries: [] }).awarded, 10);
    assert.equal(analyzeVersions({ server: 'nginx', poweredBy: null, libraries: [] }).awarded, 15);
});
