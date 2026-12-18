import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { POST as signup } from '../app/api/v1/auth/signup/route';
import { POST as login } from '../app/api/v1/auth/login/route';
import { POST as logout } from '../app/api/v1/auth/logout/route';
import { GET as me } from '../app/api/v1/me/route';
import { GET as listSites, POST as addSite } from '../app/api/v1/sites/route';
import { resetAccounts } from '../lib/store';
import { resetRateLimit } from '../lib/rate-limit';

beforeEach(() => {
    resetAccounts();
    resetRateLimit();
    process.env.HARIS_MAIL_QUIET = '1';
});

function jsonRequest(url: string, body: unknown, cookie?: string): Request {
    return new Request(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
        body: JSON.stringify(body),
    });
}

async function signupAndLogin(email = 'moataz@example.com', password = 'strong-password') {
    const signupResponse = await signup(jsonRequest('http://x/api/v1/auth/signup', { email, password }));
    assert.equal(signupResponse.status, 201);
    const loginResponse = await login(jsonRequest('http://x/api/v1/auth/login', { email, password }));
    assert.equal(loginResponse.status, 200);
    const cookie = (loginResponse.headers.get('set-cookie') ?? '').split(';')[0];
    assert.ok(cookie.startsWith('haris_session='));
    return cookie;
}

test('تسجيل حساب جديد، وبعدها نفس الإيميل بيترفض', async () => {
    const first = await signup(jsonRequest('http://x/api/v1/auth/signup', { email: 'Moataz@Example.com', password: 'strong-password' }));
    assert.equal(first.status, 201);
    const body = (await first.json()) as { user: { email: string } };
    assert.equal(body.user.email, 'moataz@example.com');

    const second = await signup(jsonRequest('http://x/api/v1/auth/signup', { email: 'moataz@example.com', password: 'another-pass' }));
    assert.equal(second.status, 409);
});

test('إيميل غلط أو كلمة سر قصيرة بيترفضوا', async () => {
    const badEmail = await signup(jsonRequest('http://x/api/v1/auth/signup', { email: 'nope', password: 'strong-password' }));
    assert.equal(badEmail.status, 422);
    const short = await signup(jsonRequest('http://x/api/v1/auth/signup', { email: 'a@b.com', password: 'short' }));
    assert.equal(short.status, 422);
});

test('دخول بكلمة سر غلط بيرجع 401', async () => {
    await signup(jsonRequest('http://x/api/v1/auth/signup', { email: 'a@b.com', password: 'strong-password' }));
    const response = await login(jsonRequest('http://x/api/v1/auth/login', { email: 'a@b.com', password: 'wrong-password' }));
    assert.equal(response.status, 401);
});

test('/me من غير كوكي بيرجع 401، ومع الكوكي بيرجع المستخدم', async () => {
    const anonymous = await me(new Request('http://x/api/v1/me'));
    assert.equal(anonymous.status, 401);

    const cookie = await signupAndLogin();
    const response = await me(new Request('http://x/api/v1/me', { headers: { cookie } }));
    assert.equal(response.status, 200);
    const body = (await response.json()) as { user: { email: string } };
    assert.equal(body.user.email, 'moataz@example.com');
});

test('تسجيل الخروج بيبطّل الجلسة', async () => {
    const cookie = await signupAndLogin();
    const out = await logout(jsonRequest('http://x/api/v1/auth/logout', {}, cookie));
    assert.equal(out.status, 200);
    const after = await me(new Request('http://x/api/v1/me', { headers: { cookie } }));
    assert.equal(after.status, 401);
});

test('إضافة موقع: محتاج جلسة، والنطاق المشترك بيترفض', async () => {
    const anonymous = await addSite(jsonRequest('http://x/api/v1/sites', { hostname: 'mo3taz.me' }));
    assert.equal(anonymous.status, 401);

    const cookie = await signupAndLogin();
    const shared = await addSite(jsonRequest('http://x/api/v1/sites', { hostname: 'something.vercel.app' }, cookie));
    assert.equal(shared.status, 422);

    const added = await addSite(jsonRequest('http://x/api/v1/sites', { hostname: 'mo3taz.me' }, cookie));
    assert.equal(added.status, 201);
    const body = (await added.json()) as {
        site: { hostname: string; status: string; verificationToken?: string };
        verification: { token: string };
    };
    assert.equal(body.site.hostname, 'mo3taz.me');
    assert.equal(body.site.status, 'pending_verification');
    assert.equal(body.site.verificationToken, undefined, 'التوكن أو الـhash ما يتسرّبش في الرد');
    assert.match(body.verification.token, /^haris-verify=/);

    const duplicate = await addSite(jsonRequest('http://x/api/v1/sites', { hostname: 'mo3taz.me' }, cookie));
    assert.equal(duplicate.status, 409);

    const list = await listSites(new Request('http://x/api/v1/sites', { headers: { cookie } }));
    const listed = (await list.json()) as { sites: { verificationToken?: string }[] };
    assert.equal(listed.sites.length, 1);
    assert.equal(listed.sites[0].verificationToken, undefined, 'قائمة المواقع ما تسرّبش التوكن');
});

test('طلب متغير من أصل تاني بيترفض (CSRF)', async () => {
    const cookie = await signupAndLogin('csrf@example.com');
    const response = await addSite(
        new Request('http://x/api/v1/sites', {
            method: 'POST',
            headers: { 'content-type': 'application/json', cookie, origin: 'https://evil.example' },
            body: JSON.stringify({ hostname: 'mo3taz.me' }),
        }),
    );
    assert.equal(response.status, 403);
    const body = (await response.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'CROSS_ORIGIN');
});

test('موقع مستخدم تاني مش بيتفحص', async () => {
    const ownerCookie = await signupAndLogin('owner@example.com');
    const added = await addSite(jsonRequest('http://x/api/v1/sites', { hostname: 'mo3taz.me' }, ownerCookie));
    const { site } = (await added.json()) as { site: { id: string } };

    const otherCookie = await signupAndLogin('other@example.com');
    const { POST: scan } = await import('../app/api/v1/sites/[id]/scan/route');
    const response = await scan(
        new Request(`http://x/api/v1/sites/${site.id}/scan`, { method: 'POST', headers: { cookie: otherCookie } }),
        { params: Promise.resolve({ id: site.id }) },
    );
    assert.equal(response.status, 404);
});

test('الموقع غير المتحقق ما بيتفحصش', async () => {
    const cookie = await signupAndLogin('scan@example.com');
    const added = await addSite(jsonRequest('http://x/api/v1/sites', { hostname: 'mo3taz.me' }, cookie));
    const { site } = (await added.json()) as { site: { id: string } };
    const { POST: scan } = await import('../app/api/v1/sites/[id]/scan/route');
    const response = await scan(
        new Request(`http://x/api/v1/sites/${site.id}/scan`, { method: 'POST', headers: { cookie } }),
        { params: Promise.resolve({ id: site.id }) },
    );
    assert.equal(response.status, 403);
    const body = (await response.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'SITE_NOT_VERIFIED');
});

test('مفتاح API بيشتغل كجلسة، والمفتاح الكامل بيظهر مرة واحدة بس', async () => {
    const cookie = await signupAndLogin('keys@example.com');
    const { POST: createKey } = await import('../app/api/v1/api-keys/route');
    const created = await createKey(jsonRequest('http://x/api/v1/api-keys', { name: 'سكريبت' }, cookie));
    assert.equal(created.status, 201);

    const body = (await created.json()) as { key: string; apiKey: { prefix: string; keyHash?: string } };
    assert.match(body.key, /^haris_[A-Za-z0-9_-]+_[A-Za-z0-9_-]+$/);
    assert.equal(body.apiKey.keyHash, undefined);

    const meResponse = await me(
        new Request('http://x/api/v1/me', { headers: { authorization: `Bearer ${body.key}` } }),
    );
    assert.equal(meResponse.status, 200);
    const meBody = (await meResponse.json()) as { user: { email: string } };
    assert.equal(meBody.user.email, 'keys@example.com');

    const revoked = await createKey(jsonRequest('http://x/api/v1/api-keys', { name: 'تاني' }, cookie));
    const revokedBody = (await revoked.json()) as { key: string; apiKey: { id: string } };
    const { DELETE } = await import('../app/api/v1/api-keys/[id]/route');
    const response = await DELETE(
        new Request(`http://x/api/v1/api-keys/${revokedBody.apiKey.id}`, { method: 'DELETE', headers: { cookie } }),
        { params: Promise.resolve({ id: revokedBody.apiKey.id }) },
    );
    assert.equal(response.status, 200);

    const afterRevoke = await me(
        new Request('http://x/api/v1/me', { headers: { authorization: `Bearer ${revokedBody.key}` } }),
    );
    assert.equal(afterRevoke.status, 401);
});
