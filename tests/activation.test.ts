import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { activationPercent, activationWindow } from '../lib/activation';
import { clientFromPglite } from '../lib/db';
import { createMemoryRepo, createPostgresRepo, type Repo } from '../lib/repo';
import * as store from '../lib/store';
import type { ScanResult } from '../lib/scanner/types';

const empty = { signups: 0, emailVerified: 0, siteAdded: 0, siteVerified: 0, scoredReport: 0 };

function fixtureReport(score: number | null): ScanResult {
    const now = new Date().toISOString();
    return {
        host: 'synthetic.example', status: score === null ? 'failed' : 'succeeded',
        startedAt: now, finishedAt: now, durationMs: 30, requestCount: 0,
        categories: [], findings: [], score, grade: score === null ? null : 'F',
        cappedBy: null, provisional: false,
    };
}

async function prepare(repo: Repo) {
    const signOnly = await repo.createUser('signup@example.com', 'fake');
    const emailOnly = await repo.createUser('email@example.com', 'fake');
    await repo.markEmailVerified(emailOnly.id);
    const pending = await repo.createUser('pending@example.com', 'fake');
    await repo.createSite(pending.id, 'pending.example', 'fake');
    const verified = await repo.createUser('verified@example.com', 'fake');
    const verifiedSite = await repo.createSite(verified.id, 'verified.example', 'fake');
    await repo.markSiteVerified(verifiedSite.id);
    const activated = await repo.createUser('activated@example.com', 'fake');
    await repo.markEmailVerified(activated.id);
    for (const host of ['first.example', 'second.example']) {
        const s = await repo.createSite(activated.id, host, 'fake');
        await repo.markSiteVerified(s.id);
        // A score of zero is still a report. Repeats must not double count owners.
        await repo.saveScan(s.id, fixtureReport(0));
        await repo.saveScan(s.id, fixtureReport(0));
    }
    const failed = await repo.createUser('failed@example.com', 'fake');
    const failedSite = await repo.createSite(failed.id, 'failed.example', 'fake');
    await repo.markSiteVerified(failedSite.id);
    await repo.saveScan(failedSite.id, fixtureReport(null));
    const admin = await repo.createUser('staff@example.com', 'fake');
    await repo.setUserRole(admin.id, 'admin');
    await repo.createUser('bootstrap@example.com', 'fake');
    const old = await repo.createUser('old@example.com', 'fake');
    return { signOnly, old };
}

const window = () => ({
    ...activationWindow(new Date(Date.now() + 60_000)),
    excludeEmails: ['BOOTSTRAP@EXAMPLE.COM'],
});
const expected = { signups: 6, emailVerified: 2, siteAdded: 4, siteVerified: 3, scoredReport: 1 };

test('activation measures distinct owner accounts from the memory repository, not visits', async () => {
    store.resetAccounts();
    try {
        const repo = createMemoryRepo(store);
        assert.deepEqual(await repo.activationMetrics(window()), empty);
        const { old } = await prepare(repo);
        old.createdAt = '2020-01-01T00:00:00.000Z';
        assert.deepEqual(await repo.activationMetrics(window()), expected);
    } finally {
        store.resetAccounts();
    }
});

test('Postgres activation uses only aggregates and ignores old/admin/deleted records and archived sites', async () => {
    const db = new PGlite();
    await db.waitReady;
    try {
        await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
        const repo = createPostgresRepo(clientFromPglite(db));
        assert.deepEqual(await repo.activationMetrics(window()), empty);
        const { old, signOnly } = await prepare(repo);
        await db.query("update users set created_at = '2020-01-01' where id = $1", [old.id]);
        const deletedUser = await repo.createUser('deleted@example.com', 'fake');
        await db.query('update users set deleted_at = now() where id = $1', [deletedUser.id]);
        const archived = await repo.createSite(signOnly.id, 'archived.example', 'fake');
        await db.query("update sites set status = 'archived' where id = $1", [archived.id]);
        const deletedSite = await repo.createSite(signOnly.id, 'deleted.example', 'fake');
        await db.query('update sites set deleted_at = now() where id = $1', [deletedSite.id]);
        const result = await repo.activationMetrics(window());
        assert.deepEqual(result, expected);
        assert.deepEqual(Object.keys(result).sort(), Object.keys(expected).sort());
    } finally {
        await db.close();
    }
});

test('30-day UTC cohort boundaries and empty-denominator percentages', () => {
    assert.deepEqual(activationWindow(new Date('2026-12-27T12:00:00.000Z')), {
        since: '2026-11-27T12:00:00.000Z', asOf: '2026-12-27T12:00:00.000Z',
    });
    assert.equal(activationPercent(0, 0), null);
    assert.equal(activationPercent(0, 6), 0);
    assert.equal(activationPercent(1, 6), 17);
    assert.equal(activationPercent(6, 6), 100);
});
