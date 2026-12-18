import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    allAddressesPublic,
    checkHostAllowed,
    isIpLiteral,
    isPrivateAddress,
    normalizeHost,
} from '../lib/scanner/guard';

test('تطبيع النطاق بيشيل البروتوكول والمسار', () => {
    assert.equal(normalizeHost('https://Example.COM/shop?x=1'), 'example.com');
    assert.equal(normalizeHost('example.com/'), 'example.com');
    assert.equal(normalizeHost('  http://sub.example.com  '), 'sub.example.com');
});

test('بروتوكول غير مدعوم بيترفض', () => {
    assert.throws(() => normalizeHost('ftp://example.com'));
    assert.throws(() => normalizeHost(''));
});

test('العناوين الداخلية بتتعرف', () => {
    for (const address of ['127.0.0.1', '10.0.0.5', '172.16.4.4', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1']) {
        assert.equal(isPrivateAddress(address), true, address);
    }
    for (const address of ['8.8.8.8', '1.1.1.1', '104.21.4.5']) {
        assert.equal(isPrivateAddress(address), false, address);
    }
});

test('عناوين IPv6 الداخلية بتتعرف', () => {
    for (const address of ['::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1', '::ffff:127.0.0.1']) {
        assert.equal(isPrivateAddress(address), true, address);
    }
    assert.equal(isPrivateAddress('2001:4860:4860::8888'), false);
});

test('كل العناوين لازم تكون عامة', () => {
    assert.equal(allAddressesPublic(['8.8.8.8', '1.1.1.1']), true);
    assert.equal(allAddressesPublic(['8.8.8.8', '10.0.0.1']), false);
    assert.equal(allAddressesPublic([]), false);
});

test('IP حرفي بيترفض', () => {
    assert.equal(isIpLiteral('1.2.3.4'), true);
    assert.equal(isIpLiteral('example.com'), false);
    assert.equal(checkHostAllowed('1.2.3.4').reason, 'IP_LITERAL');
});

test('النطاقات المحلية بتترفض', () => {
    assert.equal(checkHostAllowed('localhost').reason, 'INVALID_HOST');
    assert.equal(checkHostAllowed('server.local').reason, 'LOCAL_HOST');
    assert.equal(checkHostAllowed('db.internal').reason, 'LOCAL_HOST');
});

test('المنصات المشتركة بتترفض إلا لو النطاق بتاع صاحب المنتج', () => {
    assert.equal(checkHostAllowed('shop.vercel.app').reason, 'SHARED_PLATFORM');
    assert.equal(checkHostAllowed('mysite.github.io').reason, 'SHARED_PLATFORM');
    assert.equal(checkHostAllowed('shop.vercel.app', { ownHosts: ['shop.vercel.app'] }).ok, true);
});

test('قائمة المنع بتتقدم على أي استثناء', () => {
    const decision = checkHostAllowed('mo3taz.me', { ownHosts: ['mo3taz.me'], blocklist: ['mo3taz.me'] });
    assert.equal(decision.ok, false);
    assert.equal(decision.reason, 'DOMAIN_BLOCKED');
});

test('النطاق العادي بيمر', () => {
    assert.equal(checkHostAllowed('example.com').ok, true);
    assert.equal(checkHostAllowed('shop.example.co.uk').ok, true);
});

import { organizationalDomain } from '../lib/scanner/constants';

test('النطاق الأساسي بيتحدد صح', () => {
    assert.equal(organizationalDomain('example.com'), 'example.com');
    assert.equal(organizationalDomain('icpc-hub.vercel.app'), 'vercel.app');
    assert.equal(organizationalDomain('shop.example.co.uk'), 'example.co.uk');
    assert.equal(organizationalDomain('a.b.example.com.eg'), 'example.com.eg');
});
