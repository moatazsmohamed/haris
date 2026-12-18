import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { clientFromPglite } from '../lib/db';
import { createPostgresRepo, type Repo } from '../lib/repo';
import type { ScanResult } from '../lib/scanner/types';

/**
 * نفس مستودع الإنتاج، بس على Postgres مدمج (PGlite).
 * اللي بيعدّي هنا بيعدّي على Neon بنفس SQL.
 */

const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
let db: PGlite;
let repo: Repo;

before(async () => {
    db = new PGlite();
    await db.waitReady;
    await db.exec(schema);
    repo = createPostgresRepo(clientFromPglite(db));
});

after(async () => {
    await db?.close();
});

test('إنشاء مستخدم وقراءته بالإيميل والـid', async () => {
    const user = await repo.createUser('pg@example.com', 'scrypt$1$2$3$abc$def');
    assert.ok(user.id);
    assert.equal(user.emailVerified, false);

    const byEmail = await repo.findUserByEmail('pg@example.com');
    assert.equal(byEmail?.id, user.id);
    const byId = await repo.findUserById(user.id);
    assert.equal(byId?.email, 'pg@example.com');
});

test('تحقق الإيميل بيتسجل مرة واحدة', async () => {
    const user = await repo.createUser('verify@example.com', 'hash');
    await repo.markEmailVerified(user.id);
    const updated = await repo.findUserById(user.id);
    assert.equal(updated?.emailVerified, true);
});

test('الجلسة بتشتغل وبتنتهي وبتموت بالحذف', async () => {
    const user = await repo.createUser('session@example.com', 'hash');
    await repo.createSession('hash-live', user.id, 60_000);
    assert.equal((await repo.findSessionUser('hash-live'))?.id, user.id);
    await repo.deleteSession('hash-live');
    assert.equal(await repo.findSessionUser('hash-live'), undefined);

    await repo.createSession('hash-expired', user.id, -1000);
    assert.equal(await repo.findSessionUser('hash-expired'), undefined);
});

test('توكن الإيميل بيتستهلك مرة واحدة والتاني بيرفض', async () => {
    const user = await repo.createUser('token@example.com', 'hash');
    await repo.createEmailToken('tok-1', user.id, 'verify_email', 60_000);
    const first = await repo.consumeEmailToken('tok-1', 'verify_email');
    assert.equal(first?.userId, user.id);
    assert.equal(await repo.consumeEmailToken('tok-1', 'verify_email'), null);
    assert.equal(await repo.consumeEmailToken('missing', 'verify_email'), null);
});

test('الموقع بيتسجل، التكرار بيترفض بقيود القاعدة، والتوثيق بيغيّر الحالة', async () => {
    const user = await repo.createUser('site@example.com', 'hash');
    const site = await repo.createSite(user.id, 'mo3taz.me', 'token-hash');
    assert.equal(site.status, 'pending_verification');
    assert.equal(site.hostname, 'mo3taz.me');

    await assert.rejects(() => repo.createSite(user.id, 'mo3taz.me', 'other'), /duplicate|unique/i);

    await repo.markSiteVerified(site.id);
    const verified = await repo.getSite(user.id, site.id);
    assert.equal(verified?.status, 'verified');
    assert.ok(verified?.verifiedAt);
});

test('موقع مستخدم تاني مش بيتقرأ', async () => {
    const owner = await repo.createUser('owner-pg@example.com', 'hash');
    const other = await repo.createUser('other-pg@example.com', 'hash');
    const site = await repo.createSite(owner.id, 'owner.example', 'token');
    assert.equal(await repo.getSite(other.id, site.id), undefined);
    assert.equal((await repo.listSites(other.id)).length, 0);
});

test('نتيجة الفحص بتتخزن والدرجة بترجع مع الموقع', async () => {
    const user = await repo.createUser('scan-pg@example.com', 'hash');
    const site = await repo.createSite(user.id, 'scan.example', 'token');

    const result: ScanResult = {
        host: 'scan.example',
        status: 'succeeded',
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: 1200,
        requestCount: 2,
        categories: [],
        findings: [],
        score: 88,
        grade: 'B',
        cappedBy: null,
        provisional: false,
    };
    await repo.saveScan(site.id, result);

    const stored = await repo.getSite(user.id, site.id);
    assert.equal(stored?.score, 88);
    assert.equal(stored?.grade, 'B');
    assert.ok(stored?.lastScanAt);
});

test('حذف مستخدم بيشيل جلساته ومواقعه (on delete cascade)', async () => {
    const user = await repo.createUser('cascade@example.com', 'hash');
    await repo.createSession('cascade-token', user.id, 60_000);
    await repo.createSite(user.id, 'cascade.example', 'token');
    await db.query('delete from users where id = $1', [user.id]);

    const sessions = await db.query<{ count: string }>('select count(*)::text as count from sessions where user_id = $1', [user.id]);
    assert.equal(sessions.rows[0].count, '0');
    const sites = await db.query<{ count: string }>('select count(*)::text as count from sites where hostname = $1', ['cascade.example']);
    assert.equal(sites.rows[0].count, '0');
});

test('الفحص بيرجع من الداتايز بنفس شكل المحرك، ومعه التاريخ', async () => {
    const user = await repo.createUser('roundtrip@example.com', 'hash');
    const site = await repo.createSite(user.id, 'roundtrip.example', 'token');
    const finishedAt = new Date().toISOString();

    const result: ScanResult = {
        host: 'roundtrip.example',
        status: 'partial',
        startedAt: finishedAt,
        finishedAt,
        durationMs: 900,
        requestCount: 3,
        categories: [
            { category: 'tls', status: 'pass', awarded: 25, max: 25 },
            { category: 'headers', status: 'warn', awarded: 18, max: 30 },
        ],
        findings: [
            {
                code: 'HDR_CSP_MISSING',
                category: 'headers',
                severity: 'high',
                title: 'سياسة CSP غير موجودة',
                detail: { present: false },
                evidence: { header: 'content-security-policy' },
            },
        ],
        score: 72,
        grade: 'C',
        cappedBy: null,
        provisional: true,
    };

    await repo.saveScan(site.id, result);

    const latest = await repo.getLatestScan(user.id, site.id);
    assert.equal(latest?.host, 'roundtrip.example');
    assert.equal(latest?.score, 72);
    assert.equal(latest?.grade, 'C');
    assert.equal(latest?.categories.length, 2);
    assert.equal(latest?.findings[0]?.code, 'HDR_CSP_MISSING');
    assert.equal(latest?.findings[0]?.detail.present, false);
    assert.equal(latest?.provisional, true);

    const history = await repo.listScanHistory(user.id, site.id);
    assert.deepEqual(history.map((point) => point.score), [72]);

    // موقع مستخدم تاني ما يشوفش الفحص
    const other = await repo.createUser('other-scan@example.com', 'hash');
    assert.equal(await repo.getLatestScan(other.id, site.id), undefined);
    assert.deepEqual(await repo.listScanHistory(other.id, site.id), []);
});

test('الباقة الافتراضية والحصص وترقية الاشتراك', async () => {
    const user = await repo.createUser('plan@example.com', 'hash');
    const plan = await repo.getPlanForUser(user.id);
    assert.equal(plan.code, 'free');
    assert.equal(plan.maxSites, 1);

    assert.equal(await repo.getUsage(user.id, 'scan'), 0);
    assert.equal(await repo.incrementUsage(user.id, 'scan'), 1);
    assert.equal(await repo.incrementUsage(user.id, 'scan'), 2);

    await repo.activateSubscription(user.id, 'monthly', 'paymob-ref', new Date(Date.now() + 86_400_000).toISOString());
    const upgraded = await repo.getPlanForUser(user.id);
    assert.equal(upgraded.code, 'monthly');
    assert.equal(upgraded.maxSites, 5);
});

test('التنبيهات بتتسجل وترجع مع اسم الموقع', async () => {
    const user = await repo.createUser('notify@example.com', 'hash');
    const site = await repo.createSite(user.id, 'notify.example', 'token');
    await repo.createNotification(user.id, site.id, 'score_drop', { from: 80, to: 70 });

    const list = await repo.listNotifications(user.id);
    assert.equal(list.length, 1);
    assert.equal(list[0].kind, 'score_drop');
    assert.equal(list[0].hostname, 'notify.example');
    assert.deepEqual(list[0].payload, { from: 80, to: 70 });
});

test('مفاتيح الـAPI: الإنشاء والقائمة والإلغاء والبحث بالـhash', async () => {
    const user = await repo.createUser('apikey@example.com', 'hash');
    const created = await repo.createApiKey(user.id, 'سكريبت المتابعة', 'abcd1234', 'hash-value', ['read']);
    assert.ok(created.id);
    assert.equal(created.prefix, 'abcd1234');
    assert.equal('keyHash' in created, false, 'الـhash ما بيرجعش للواجهة');

    const list = await repo.listApiKeys(user.id);
    assert.equal(list.length, 1);
    assert.equal(list[0].name, 'سكريبت المتابعة');

    const found = await repo.findApiKeyByHash('hash-value');
    assert.equal(found?.userId, user.id);
    assert.deepEqual(found?.scopes, ['read']);

    await repo.touchApiKey(created.id);
    await repo.revokeApiKey(user.id, created.id);
    assert.equal(await repo.findApiKeyByHash('hash-value'), undefined);
    assert.equal((await repo.listApiKeys(user.id)).length, 0);
});
