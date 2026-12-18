import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
    EMAIL_TOKEN_TTL_MS,
    SESSION_TTL_MS,
    hashPassword,
    isEmailShaped,
    normalizeEmail,
    readCookie,
    sessionCookie,
    sha256,
    verifyPassword,
} from '../lib/auth';
import {
    consumeEmailToken,
    createEmailToken,
    createSession,
    createUser,
    deleteSession,
    findSessionUser,
    markEmailVerified,
    resetAccounts,
} from '../lib/store';

beforeEach(() => resetAccounts());

test('كلمة السر بتتخزن كـhash وبتتحقق صح', async () => {
    const stored = await hashPassword('correct horse battery');
    assert.match(stored, /^scrypt\$\d+\$\d+\$\d+\$/);
    assert.ok(!stored.includes('correct horse battery'));
    assert.equal(await verifyPassword('correct horse battery', stored), true);
    assert.equal(await verifyPassword('wrong password', stored), false);
});

test('كلمتين سر متطابقتين بيطلعوا hash مختلف (salt عشوائي)', async () => {
    const a = await hashPassword('same password here');
    const b = await hashPassword('same password here');
    assert.notEqual(a, b);
    assert.equal(await verifyPassword('same password here', a), true);
    assert.equal(await verifyPassword('same password here', b), true);
});

test('كلمة سر أقل من ٨ حروف بترفض', async () => {
    await assert.rejects(() => hashPassword('short'), /PASSWORD_TOO_SHORT/);
});

test('الإيميل بيتطبع ويتراجع شكله', () => {
    assert.equal(normalizeEmail('  Moataz@Example.COM '), 'moataz@example.com');
    assert.equal(isEmailShaped('moataz@example.com'), true);
    assert.equal(isEmailShaped('not-an-email'), false);
});

test('الجلسة بترجع المستخدم، وبتموت بعد الحذف', () => {
    const user = createUser('a@example.com', 'hash');
    const tokenHash = sha256('token-one');
    createSession(tokenHash, user.id, SESSION_TTL_MS);
    assert.equal(findSessionUser(tokenHash)?.id, user.id);
    deleteSession(tokenHash);
    assert.equal(findSessionUser(tokenHash), undefined);
});

test('الجلسة المنتهية بترفض', () => {
    const user = createUser('b@example.com', 'hash');
    const tokenHash = sha256('token-two');
    createSession(tokenHash, user.id, -1000);
    assert.equal(findSessionUser(tokenHash), undefined);
});

test('توكن الإيميل بيتستهلك مرة واحدة بس', () => {
    const user = createUser('c@example.com', 'hash');
    const tokenHash = sha256('email-token');
    createEmailToken(tokenHash, user.id, 'verify_email', EMAIL_TOKEN_TTL_MS);
    const first = consumeEmailToken(tokenHash, 'verify_email');
    assert.ok(first);
    markEmailVerified(user.id);
    assert.equal(consumeEmailToken(tokenHash, 'verify_email'), null);
});

test('توكن منتهي أو بنوع تاني بترفض', () => {
    const user = createUser('d@example.com', 'hash');
    const expired = sha256('expired');
    createEmailToken(expired, user.id, 'verify_email', -1000);
    assert.equal(consumeEmailToken(expired, 'verify_email'), null);

    const wrongPurpose = sha256('purpose');
    createEmailToken(wrongPurpose, user.id, 'reset_password', EMAIL_TOKEN_TTL_MS);
    assert.equal(consumeEmailToken(wrongPurpose, 'verify_email'), null);
});

test('كوكي الجلسة فيها HttpOnly وSameSite وSecure في الإنتاج', () => {
    const dev = sessionCookie('tok', false);
    assert.match(dev, /HttpOnly/);
    assert.match(dev, /SameSite=Lax/);
    assert.ok(!dev.includes('Secure'));
    assert.match(sessionCookie('tok', true), /Secure/);
    assert.equal(readCookie('a=1; haris_session=abc; b=2', 'haris_session'), 'abc');
    assert.equal(readCookie(null, 'haris_session'), null);
});
