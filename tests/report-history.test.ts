import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { clientFromPglite } from '../lib/db';
import { createMemoryRepo, createPostgresRepo, type Repo } from '../lib/repo';
import { compareReports, isReportId, reportLimit } from '../lib/report-history';
import * as store from '../lib/store';
import type { CategoryScore, Finding, ScanResult } from '../lib/scanner/types';

const measured: CategoryScore[] = [
    { category: 'tls', status: 'pass', awarded: 25, max: 25 },
    { category: 'headers', status: 'warn', awarded: 20, max: 30 },
    { category: 'cookies', status: 'pass', awarded: 20, max: 20 },
    { category: 'versions', status: 'pass', awarded: 15, max: 15 },
    { category: 'email', status: 'pass', awarded: 10, max: 10 },
];
const header: Finding = {
    category: 'headers', code: 'HDR_CSP_MISSING', severity: 'high', title: 'نتيجة تجريبية',
    detail: { present: false }, evidence: { checked: 'fixture' },
};
const tls: Finding = {
    category: 'tls', code: 'TLS_CERT_EXPIRING', severity: 'medium', title: 'قياس تجريبي للشهادة',
    detail: { synthetic: true }, evidence: {},
};
function result(date: string, overrides: Partial<ScanResult> = {}): ScanResult {
    return {
        host: 'fixture.example', status: 'succeeded', startedAt: date, finishedAt: date,
        durationMs: 20, requestCount: 0, categories: structuredClone(measured),
        findings: [], score: 90, grade: 'A', cappedBy: null, provisional: false,
        ...overrides,
    };
}

async function verifyHistory(repo: Repo) {
    const owner = await repo.createUser('history-owner@example.com', 'fixture');
    const other = await repo.createUser('other@example.com', 'fixture');
    const site = await repo.createSite(owner.id, 'fixture.example', 'fixture-token');
    const secondSite = await repo.createSite(owner.id, 'second.example', 'fixture-token-2');
    await repo.markSiteVerified(site.id);
    await repo.saveScan(site.id, result('2026-12-20T10:00:00.000Z', { score: 0, grade: 'F', findings: [header] }));
    await repo.saveScan(site.id, result('2026-12-21T10:00:00.000Z', { status: 'partial', findings: [tls], score: 90 }));
    await repo.saveScan(site.id, result('2026-12-22T10:00:00.000Z', { status: 'failed', score: null, grade: null, categories: [], provisional: true }));

    const history = await repo.listStoredReports(owner.id, site.id);
    assert.equal(history.length, 2, 'failed attempt is not a saved result');
    assert.deepEqual(history.map((record) => record.score), [90, 0]);
    assert.ok(history.every((record) => isReportId(record.id)));
    assert.notEqual(history[0].id, history[1].id);
    assert.deepEqual(await repo.listStoredReports(owner.id, site.id, 1), history.slice(0, 1));
    const older = await repo.getStoredReport(owner.id, site.id, history[1].id);
    const newer = await repo.getStoredReport(owner.id, site.id, history[0].id);
    assert.equal(older?.result.score, 0);
    assert.equal(older?.result.findings[0]?.code, header.code);
    assert.equal(newer?.result.findings[0]?.code, tls.code);
    assert.equal((await repo.getLatestScan(owner.id, site.id))?.score, 90);
    assert.equal(await repo.getStoredReport(owner.id, site.id, 'bad-id'), undefined);
    assert.equal(await repo.getStoredReport(owner.id, secondSite.id, history[1].id), undefined);
    assert.equal(await repo.getStoredReport(other.id, site.id, history[1].id), undefined);
    assert.deepEqual(await repo.listStoredReports(other.id, site.id), []);
    assert.equal(await repo.getLatestScan(other.id, site.id), undefined);
    assert.deepEqual(await repo.listScanHistory(other.id, site.id), []);
    return { owner, site, history };
}

test('memory report snapshots and existing history are owner-scoped', async () => {
    store.resetAccounts();
    try {
        await verifyHistory(createMemoryRepo(store));
    } finally {
        store.resetAccounts();
    }
});

test('Postgres loads each real stored snapshot and excludes deleted or other-owner sites', async () => {
    const db = new PGlite();
    await db.waitReady;
    try {
        await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
        const repo = createPostgresRepo(clientFromPglite(db));
        const { owner, site, history } = await verifyHistory(repo);
        await db.query('update sites set deleted_at = now() where id = $1', [site.id]);
        assert.equal(await repo.getStoredReport(owner.id, site.id, history[1].id), undefined);
        assert.equal(await repo.getLatestScan(owner.id, site.id), undefined);
        assert.deepEqual(await repo.listStoredReports(owner.id, site.id), []);
        assert.deepEqual(await repo.listScanHistory(owner.id, site.id), []);
    } finally {
        await db.close();
    }
});

test('comparison distinguishes comparable findings from unmeasured categories', () => {
    const previous = result('2026-12-20T10:00:00.000Z', { score: 80, grade: 'B', findings: [header, header] });
    const current = result('2026-12-21T10:00:00.000Z', { score: 90, findings: [tls, tls] });
    const full = compareReports(previous, current);
    assert.equal(full.scoreDelta, 10);
    assert.deepEqual(full.newlyObserved.map((x) => x.code), [tls.code]);
    assert.deepEqual(full.noLongerObserved.map((x) => x.code), [header.code]);

    const incomplete = result('2026-12-21T10:00:00.000Z', {
        status: 'partial', findings: [tls], provisional: true,
        categories: measured.map((c) => c.category === 'headers' ? { ...c, status: 'error', awarded: 0 } : c),
    });
    const partial = compareReports(previous, incomplete);
    assert.equal(partial.scoreDelta, null);
    assert.deepEqual(partial.noLongerObserved, []);
    assert.deepEqual(partial.categories.find((c) => c.category === 'headers'), {
        category: 'headers', before: 20, after: null, max: null, delta: null,
    });
    assert.deepEqual(partial.newlyObserved.map((x) => x.code), [tls.code]);
});

test('changed category weight or coverage prevents misleading total comparison', () => {
    const previous = result('2026-12-20T10:00:00.000Z', { findings: [header] });
    const current = result('2026-12-21T10:00:00.000Z', {
        categories: measured.map((c) => c.category === 'headers' ? { ...c, max: 40 } : c),
    });
    const diff = compareReports(previous, current);
    assert.equal(diff.scoreDelta, null);
    assert.equal(diff.categories.find((c) => c.category === 'headers')?.delta, null);
    assert.deepEqual(diff.noLongerObserved, []);
    assert.equal(reportLimit(500), 50);
    assert.equal(reportLimit(-1), 1);
    assert.equal(reportLimit(NaN), 24);
    assert.throws(() => compareReports(previous, { ...current, host: 'different.example' }), /same hostname/);
});
