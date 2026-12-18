import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/**
 * تحقق حقيقي من المخطط على Postgres مدمج (PGlite = نفس محرك Postgres على WASM).
 * نفس الملف بيروح للإنتاج على Neon من غير أي تغيير.
 */

const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
let db: PGlite;

before(async () => {
    db = new PGlite();
    await db.waitReady;
    await db.exec(schema);
});

after(async () => {
    await db?.close();
});

test('المخطط بيتطبق من غير أخطاء وكل الجداول موجودة', async () => {
    const { rows } = await db.query<{ table_name: string }>(
        `select table_name from information_schema.tables
         where table_schema = 'public' order by table_name`,
    );
    const tables = rows.map((row) => row.table_name);
    for (const expected of [
        'users',
        'sessions',
        'email_tokens',
        'sites',
        'site_verifications',
        'scans',
        'scan_checks',
        'findings',
        'ai_explanations',
        'api_keys',
        'plans',
        'subscriptions',
        'usage_counters',
        'notifications',
        'domain_blocklist',
        'audit_log',
    ]) {
        assert.ok(tables.includes(expected), `الجدول ناقص: ${expected}`);
    }
});

test('الباقات الثلاثة اتزرعت', async () => {
    const { rows } = await db.query<{ code: string }>('select code from plans order by price_egp');
    assert.deepEqual(rows.map((row) => row.code), ['free', 'monthly', 'yearly']);
});

test('الإيميل فريد حتى لو الحروف مختلفة', async () => {
    await db.query(
        `insert into users (email, password_hash) values ('owner@example.com', 'hash')`,
    );
    await assert.rejects(
        db.query(`insert into users (email, password_hash) values ('Owner@Example.com', 'hash')`),
        /duplicate key|unique/i,
    );
});

test('دورة كاملة: مستخدم، موقع، فحص، نتائج', async () => {
    const user = await db.query<{ id: string }>(
        `insert into users (email, password_hash) values ('scan@example.com', 'hash') returning id`,
    );
    const userId = user.rows[0].id;

    const site = await db.query<{ id: string }>(
        `insert into sites (user_id, hostname, verify_token_hash, verify_expires_at)
         values ($1, 'example.com', 'tokenhash', now() + interval '48 hours') returning id`,
        [userId],
    );
    const siteId = site.rows[0].id;

    const scan = await db.query<{ id: string }>(
        `insert into scans (site_id, trigger, engine_version) values ($1, 'manual', '1.0.0') returning id`,
        [siteId],
    );
    const scanId = scan.rows[0].id;

    await db.query(
        `insert into scan_checks (scan_id, category, status, score_awarded, score_max)
         values ($1, 'tls', 'pass', 25, 25), ($1, 'headers', 'fail', 11, 30)`,
        [scanId],
    );

    await db.query(
        `insert into findings (scan_id, site_id, code, category, severity, title_ar, detail, evidence, first_seen_scan, last_seen_scan)
         values ($1, $2, 'HDR_CSP_MISSING', 'headers', 'high', 'سياسة CSP غير موجودة', '{}'::jsonb, '{}'::jsonb, $1, $1)`,
        [scanId, siteId],
    );

    await db.query(
        `update scans set status = 'succeeded', score = 62, grade = 'C', finished_at = now() where id = $1`,
        [scanId],
    );

    const read = await db.query<{ score: number; grade: string; findings: number }>(
        `select s.score, s.grade, count(f.id)::int as findings
         from scans s left join findings f on f.scan_id = s.id
         where s.id = $1 group by s.score, s.grade`,
        [scanId],
    );
    assert.equal(read.rows[0].score, 62);
    assert.equal(read.rows[0].grade, 'C');
    assert.equal(read.rows[0].findings, 1);
});

test('مفيش فحصين نشطين لنفس الموقع', async () => {
    const user = await db.query<{ id: string }>(
        `insert into users (email, password_hash) values ('queue@example.com', 'hash') returning id`,
    );
    const site = await db.query<{ id: string }>(
        `insert into sites (user_id, hostname, verify_token_hash, verify_expires_at)
         values ($1, 'queue.example.com', 'tokenhash', now() + interval '48 hours') returning id`,
        [user.rows[0].id],
    );

    await db.query(`insert into scans (site_id, trigger, engine_version) values ($1, 'manual', '1.0.0')`, [
        site.rows[0].id,
    ]);
    await assert.rejects(
        db.query(`insert into scans (site_id, trigger, engine_version) values ($1, 'manual', '1.0.0')`, [
            site.rows[0].id,
        ]),
        /duplicate key|unique/i,
    );
});

test('استعلام الطابور بياخد أقدم فحص ويعلّمه شغال', async () => {
    const claimed = await db.query<{ id: string; site_id: string }>(
        `with job as (
             select id from scans where status = 'queued' order by created_at for update skip locked limit 1
         )
         update scans s set status = 'running', started_at = now() from job
         where s.id = job.id returning s.id, s.site_id`,
    );
    assert.equal(claimed.rows.length, 1);

    const next = await db.query<{ count: number }>(
        `select count(*)::int as count from scans where status = 'queued'`,
    );
    assert.equal(next.rows[0].count, 0);
});

test('الدرجة بتترفض لو خارج 0..100 والتقييم لو مش من A..F', async () => {
    const scan = await db.query<{ id: string }>(`select id from scans limit 1`);
    await assert.rejects(
        db.query(`update scans set score = 140 where id = $1`, [scan.rows[0].id]),
        /check constraint|violates/i,
    );
    await assert.rejects(
        db.query(`update scans set grade = 'Z' where id = $1`, [scan.rows[0].id]),
        /check constraint|violates/i,
    );
});

test('عدّاد الحصص بيزيد ذريًا', async () => {
    const user = await db.query<{ id: string }>(`select id from users limit 1`);
    const userId = user.rows[0].id;

    const bump = `insert into usage_counters (user_id, kind, period, used) values ($1, 'scan', date_trunc('month', now())::date, 1)
                  on conflict (user_id, kind, period) do update set used = usage_counters.used + 1 returning used`;

    const first = await db.query<{ used: number }>(bump, [userId]);
    const second = await db.query<{ used: number }>(bump, [userId]);
    assert.equal(first.rows[0].used, 1);
    assert.equal(second.rows[0].used, 2);
});
