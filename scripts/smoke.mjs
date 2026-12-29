/**
 * Local-only production-build smoke test and latency baseline.
 * No scans, external websites, real credentials, email delivery or payment calls.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const host = '127.0.0.1';
const appEnvFiles = ['.env', '.env.local', '.env.production', '.env.production.local'];
if (appEnvFiles.some((name) => existsSync(name))) {
    throw new Error('Run smoke tests from an isolated checkout without environment files.');
}
if (!existsSync('.next/BUILD_ID')) {
    throw new Error('Run npm run build first.');
}

const reservation = createServer();
await new Promise((resolve, reject) => {
    reservation.once('error', reject);
    reservation.listen(0, host, resolve);
});
const port = reservation.address().port;
await new Promise((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
const base = 'http://' + host + ':' + port;
const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '--hostname', host, '--port', String(port)], {
    env: {
        PATH: process.env.PATH ?? '',
        HOME: process.env.HOME ?? '',
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        HARIS_MAIL_QUIET: '1',
        HARIS_ADMIN_EMAILS: 'smoke-admin@example.com',
        HARIS_APP_URL: base,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
});
let logs = '';
child.stdout.on('data', (chunk) => { logs = (logs + chunk).slice(-6000); });
child.stderr.on('data', (chunk) => { logs = (logs + chunk).slice(-6000); });

async function request(path, options = {}) {
    assert.ok(path.startsWith('/') && !path.startsWith('//'), 'relative local path required');
    return fetch(new URL(path, base), {
        ...options,
        redirect: 'manual',
        signal: AbortSignal.timeout(5000),
    });
}

async function post(path, body, cookie) {
    return request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
        body: JSON.stringify(body),
    });
}

async function ready() {
    for (let attempt = 0; attempt < 60; attempt++) {
        if (child.exitCode !== null || child.signalCode !== null) throw new Error('Next start exited before readiness.');
        try {
            const response = await request('/');
            await response.arrayBuffer();
            if (response.ok) return;
        } catch { /* wait for listener */ }
        await delay(250);
    }
    throw new Error('Next server did not become ready.');
}

const timings = {};
async function measure(path, status, headers = {}) {
    const samples = [];
    for (let index = 0; index < 13; index++) {
        const start = performance.now();
        const response = await request(path, { headers });
        assert.equal(response.status, status, path);
        await response.arrayBuffer();
        if (index > 0) samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    timings[path] = {
        requests: samples.length,
        p50_ms: Math.round(samples[Math.ceil(samples.length * .5) - 1] * 10) / 10,
        p95_ms: Math.round(samples[Math.ceil(samples.length * .95) - 1] * 10) / 10,
    };
}

try {
    await ready();
    const home = await request('/');
    assert.equal(home.status, 200);
    assert.match(await home.text(), /lang="ar"[^>]*dir="rtl"/);
    const loginPage = await request('/login');
    assert.equal(loginPage.status, 200);
    await loginPage.arrayBuffer();

    const before = await request('/api/v1/me');
    assert.equal(before.status, 401);
    await before.arrayBuffer();

    const credentials = { email: 'smoke@example.com', password: 'local-smoke-password' };
    const signup = await post('/api/v1/auth/signup', credentials);
    assert.equal(signup.status, 201);
    assert.equal((await signup.json()).user.email, credentials.email);

    const login = await post('/api/v1/auth/login', credentials);
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie')?.split(';')[0];
    assert.match(cookie ?? '', /^haris_session=/);
    await login.arrayBuffer();

    const cookieHeader = { cookie };
    const me = await request('/api/v1/me', { headers: cookieHeader });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).user.email, credentials.email);

    const list = await request('/api/v1/sites', { headers: cookieHeader });
    assert.equal(list.status, 200);
    assert.deepEqual((await list.json()).sites, []);

    // Register test data only; no ownership verification or outbound scan.
    const added = await post('/api/v1/sites', { hostname: 'example.com' }, cookie);
    assert.equal(added.status, 201);
    const registered = await added.json();
    assert.equal(registered.site.status, 'pending_verification');
    assert.equal(registered.site.hostname, 'example.com');

    const after = await request('/api/v1/sites', { headers: cookieHeader });
    assert.equal(after.status, 200);
    assert.equal((await after.json()).sites.length, 1);

    // Resume is read-only, starts at verification, and never serializes the
    // original proof/hash. The explicit rotation endpoint is tested only on
    // this isolated, synthetic pending site; no verification network call.
    assert.match(registered.verification.token, /^haris-verify=/);
    const proofHash = createHash('sha256').update(registered.verification.token).digest('hex');
    const resume = await request(`/sites/new?site=${registered.site.id}`, { headers: cookieHeader });
    assert.equal(resume.status, 200);
    const resumeHtml = await resume.text();
    assert.match(resumeHtml, /aria-label="استكمال إثبات الملكية"/);
    assert.match(resumeHtml, /aria-current="step"/);
    assert.match(resumeHtml, /لو نشرت القيمة قبل كده/);
    assert.match(resumeHtml, /طلب توكن جديد/);
    assert.ok(!resumeHtml.includes(registered.verification.token), 'resume must not serialize original proof');
    assert.ok(!resumeHtml.includes(proofHash), 'resume must not serialize stored hash');
    const badResume = await request('/sites/new?site=not-a-real-site', { headers: cookieHeader });
    assert.match(await badResume.text(), /الموقع مش موجود أو مش متاح لحسابك/);
    const rotated = await post(`/api/v1/sites/${registered.site.id}/verification-token`, {}, cookie);
    assert.equal(rotated.status, 200);
    const newProof = (await rotated.json()).verification.token;
    assert.match(newProof, /^haris-verify=/);
    assert.notEqual(newProof, registered.verification.token);
    const afterRotation = await request(`/sites/new?site=${registered.site.id}`, { headers: cookieHeader });
    const afterRotationHtml = await afterRotation.text();
    assert.match(afterRotationHtml, /aria-label="استكمال إثبات الملكية"/);
    assert.ok(!afterRotationHtml.includes(newProof));
    assert.ok(!afterRotationHtml.includes(createHash('sha256').update(newProof).digest('hex')));

    // The real site route exposes an empty, owner-only saved-report timeline
    // before any verified scan; this smoke run never calls the scanner.
    const sitePage = await request(`/sites/${registered.site.id}`, { headers: cookieHeader });
    assert.equal(sitePage.status, 200);
    assert.match(await sitePage.text(), /aria-label="سجل التقارير المحفوظة"/);
    const noReport = await request(`/scans/${registered.site.id}`, { headers: cookieHeader });
    assert.equal(noReport.status, 200);
    assert.match(await noReport.text(), /مفيش فحص لسه/);
    const invalidReport = await request(`/scans/${registered.site.id}?report=invalid-report-id`, { headers: cookieHeader });
    assert.doesNotMatch(await invalidReport.text(), /aria-label="سجل التقارير المحفوظة"/);

    // Existing admin boundary protects the aggregate panel; an owner must not see it.
    const ownerAdmin = await request('/admin', { headers: cookieHeader });
    assert.doesNotMatch(await ownerAdmin.text(), /aria-label="تفعيل الحسابات الجديدة"/);
    const adminCredentials = { email: 'smoke-admin@example.com', password: 'local-smoke-password' };
    const adminSignup = await post('/api/v1/auth/signup', adminCredentials);
    assert.equal(adminSignup.status, 201);
    await adminSignup.arrayBuffer();
    const adminLogin = await post('/api/v1/auth/login', adminCredentials);
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.headers.get('set-cookie')?.split(';')[0];
    assert.match(adminCookie ?? '', /^haris_session=/);
    await adminLogin.arrayBuffer();
    const unrelatedSite = await request(`/sites/${registered.site.id}`, { headers: { cookie: adminCookie } });
    assert.doesNotMatch(await unrelatedSite.text(), /aria-label="سجل التقارير المحفوظة"/);
    const unrelatedResume = await request(`/sites/new?site=${registered.site.id}`, { headers: { cookie: adminCookie } });
    const unrelatedResumeHtml = await unrelatedResume.text();
    assert.match(unrelatedResumeHtml, /الموقع مش موجود أو مش متاح لحسابك/);
    assert.doesNotMatch(unrelatedResumeHtml, /aria-label="استكمال إثبات الملكية"/);
    assert.ok(!unrelatedResumeHtml.includes(newProof));
    const adminPage = await request('/admin', { headers: { cookie: adminCookie } });
    assert.equal(adminPage.status, 200);
    const panel = (await adminPage.text()).match(/<section[^>]*aria-label="تفعيل الحسابات الجديدة"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(panel, 'admin activation panel rendered');
    assert.match(panel, /رحلة التفعيل خلال آخر ٣٠ يوم/);
    // No individual identifiers in the aggregate panel itself. The existing,
    // separate admin operational tables are outside this panel.
    assert.doesNotMatch(panel, /smoke@example\.com|smoke-admin@example\.com|>example\.com</);

    await measure('/', 200);
    await measure('/login', 200);
    await measure('/api/v1/me', 200, cookieHeader);

    const logout = await post('/api/v1/auth/logout', {}, cookie);
    assert.equal(logout.status, 200);
    await logout.arrayBuffer();
    const loggedOut = await request('/api/v1/me', { headers: cookieHeader });
    assert.equal(loggedOut.status, 401);
    await loggedOut.arrayBuffer();

    console.log('Local smoke workflow passed (signup, login, site registration, read-only ownership resume, explicit token renewal, admin-only aggregate, logout).');
    console.log(JSON.stringify({ environment: 'local production build; sequential, warm HTTP requests', timings }, null, 2));
} catch (error) {
    if (logs) console.error(logs);
    throw error;
} finally {
    child.kill('SIGTERM');
    const stopped = await Promise.race([
        new Promise((resolve) => child.once('exit', () => resolve(true))),
        delay(3000, false),
    ]);
    if (!stopped && child.exitCode === null) child.kill('SIGKILL');
}
