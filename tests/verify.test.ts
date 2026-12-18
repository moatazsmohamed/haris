import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isVerifyMethod, newVerifyToken, parseMetaToken, tokenMatches } from '../lib/verify';
import { sha256 } from '../lib/auth';

test('مطابقة التوكن بالـhash من غير ما نخزن التوكن نفسه', () => {
    const token = newVerifyToken('abc123');
    assert.equal(token, 'haris-verify=abc123');
    const hash = sha256(token);

    assert.equal(tokenMatches(token, hash), true);
    assert.equal(tokenMatches(`  ${token}\n`, hash), true, 'المسافات الزايدة بتتنضف');
    assert.equal(tokenMatches('haris-verify=other', hash), false);
    assert.equal(tokenMatches(token, sha256('different')), false);
});

test('استخراج وسم meta', () => {
    const html =
        '<html><head><meta name="description" content="x"><meta name="haris-verify" content="secret-token"></head></html>';
    assert.equal(parseMetaToken(html), 'secret-token');
    assert.equal(parseMetaToken("<meta name='haris-verify' content='abc'>"), 'abc');
    assert.equal(parseMetaToken('<meta name="other" content="x">'), null);
    assert.equal(parseMetaToken('<meta name="haris-verify">'), null);
    assert.equal(parseMetaToken('مفيش html خالص'), null);
});

test('طرق التحقق المعروفة بس', () => {
    assert.equal(isVerifyMethod('dns_txt'), true);
    assert.equal(isVerifyMethod('html_file'), true);
    assert.equal(isVerifyMethod('meta_tag'), true);
    assert.equal(isVerifyMethod('nope'), false);
    assert.equal(isVerifyMethod(null), false);
});
