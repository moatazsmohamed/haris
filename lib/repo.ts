import { randomUUID } from 'node:crypto';
import type { DbClient } from './db';
import type { ApiSite, EmailToken, User } from './store';
import type { Category, CheckStatus, Grade, ScanResult, ScanStatus, Severity } from './scanner/types';
import type { VerifyMethod } from './verify';

/**
 * مستودع واحد بواجهة واحدة، وله تنفيذين: ذاكرة (للتطوير) وPostgres (للإنتاج والاختبارات).
 * المسارات بتتكلم مع الواجهة دي بس، عشان تبديل المخزن يبقى في مكان واحد.
 */

export type ScanHistoryPoint = { score: number; grade: Grade; at: string };

export type Repo = {
    createUser(email: string, passwordHash: string): Promise<User>;
    findUserByEmail(email: string): Promise<User | undefined>;
    findUserById(id: string): Promise<User | undefined>;
    markEmailVerified(userId: string): Promise<void>;
    createSession(tokenHash: string, userId: string, ttlMs: number): Promise<void>;
    findSessionUser(tokenHash: string): Promise<User | undefined>;
    deleteSession(tokenHash: string): Promise<void>;
    createEmailToken(tokenHash: string, userId: string, kind: EmailToken['purpose'], ttlMs: number): Promise<void>;
    consumeEmailToken(tokenHash: string, kind: EmailToken['purpose']): Promise<EmailToken | null>;
    listSites(userId: string): Promise<ApiSite[]>;
    createSite(userId: string, hostname: string, verifyTokenHash: string): Promise<ApiSite>;
    getSite(userId: string, siteId: string): Promise<ApiSite | undefined>;
    findSiteByHostname(userId: string, hostname: string): Promise<ApiSite | undefined>;
    markSiteVerified(siteId: string, method?: VerifyMethod): Promise<void>;
    regenerateVerifyToken(siteId: string, tokenHash: string): Promise<void>;
    recordVerification(siteId: string, method: VerifyMethod, status: 'pass' | 'fail', evidence: Record<string, unknown>): Promise<void>;
    saveScan(siteId: string, result: ScanResult): Promise<void>;
    getLatestScan(userId: string, siteId: string): Promise<ScanResult | undefined>;
    listScanHistory(userId: string, siteId: string, limit?: number): Promise<ScanHistoryPoint[]>;
};

type UserRow = {
    id: string;
    email: string;
    password_hash: string;
    email_verified_at: string | Date | null;
    created_at: string | Date;
};

type SiteRow = {
    id: string;
    user_id: string;
    hostname: string;
    status: ApiSite['status'];
    verify_token_hash: string;
    verify_expires_at: string | Date | null;
    verification_method: VerifyMethod | null;
    next_scan_at: string | Date | null;
    verified_at: string | Date | null;
    created_at: string | Date;
    score: number | null;
    grade: Grade | null;
    last_scan_at: string | Date | null;
    findings_count: number | null;
};

type ScanRow = {
    id: string;
    hostname: string;
    status: ScanStatus;
    score: number | null;
    grade: Grade | null;
    capped_by: string | null;
    started_at: string | Date | null;
    finished_at: string | Date | null;
    duration_ms: number | null;
    request_count: number | null;
};

type CheckRow = {
    category: string;
    status: CheckStatus;
    score_awarded: number;
    score_max: number;
};

type FindingRow = {
    code: string;
    category: string;
    severity: Severity;
    title_ar: string;
    detail: Record<string, unknown> | null;
    evidence: Record<string, unknown> | null;
};

function iso(value: string | Date | null): string | null {
    if (!value) return null;
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toUser(row: UserRow): User {
    return {
        id: row.id,
        email: row.email,
        passwordHash: row.password_hash,
        emailVerified: Boolean(row.email_verified_at),
        createdAt: iso(row.created_at) ?? new Date().toISOString(),
    };
}

function toSite(row: SiteRow): ApiSite {
    return {
        id: row.id,
        userId: row.user_id,
        hostname: row.hostname,
        status: row.status === 'verified' ? 'verified' : 'pending_verification',
        verificationToken: row.verify_token_hash,
        verifyExpiresAt: iso(row.verify_expires_at) ?? undefined,
        verificationMethod: row.verification_method,
        createdAt: iso(row.created_at) ?? new Date().toISOString(),
        verifiedAt: iso(row.verified_at),
        lastScanAt: iso(row.last_scan_at),
        nextScanAt: iso(row.next_scan_at),
        findingsCount: row.findings_count ?? 0,
        score: row.score ?? null,
        grade: row.grade ?? null,
        scan: null,
    };
}

const SITE_SELECT = `
    select s.*, (
        select sc.score from scans sc where sc.site_id = s.id and sc.status = 'succeeded'
        order by sc.finished_at desc nulls last limit 1
    ) as score, (
        select sc.grade from scans sc where sc.site_id = s.id and sc.status = 'succeeded'
        order by sc.finished_at desc nulls last limit 1
    ) as grade, (
        select sc.finished_at from scans sc where sc.site_id = s.id and sc.status = 'succeeded'
        order by sc.finished_at desc nulls last limit 1
    ) as last_scan_at, (
        select count(*)::int from findings f where f.site_id = s.id and f.state = 'open'
    ) as findings_count
    from sites s`;

export function createPostgresRepo(db: DbClient): Repo {
    return {
        async createUser(email, passwordHash) {
            const { rows } = await db.query<UserRow>(
                'insert into users (email, password_hash) values ($1, $2) returning *',
                [email, passwordHash],
            );
            return toUser(rows[0]);
        },

        async findUserByEmail(email) {
            const { rows } = await db.query<UserRow>('select * from users where email = $1 and deleted_at is null', [email]);
            return rows[0] ? toUser(rows[0]) : undefined;
        },

        async findUserById(id) {
            const { rows } = await db.query<UserRow>('select * from users where id = $1 and deleted_at is null', [id]);
            return rows[0] ? toUser(rows[0]) : undefined;
        },

        async markEmailVerified(userId) {
            await db.query('update users set email_verified_at = now() where id = $1 and email_verified_at is null', [userId]);
        },

        async createSession(tokenHash, userId, ttlMs) {
            await db.query(
                `insert into sessions (user_id, token_hash, expires_at)
                 values ($1, $2, now() + ($3::text || ' milliseconds')::interval)`,
                [userId, tokenHash, String(ttlMs)],
            );
        },

        async findSessionUser(tokenHash) {
            const { rows } = await db.query<UserRow>(
                `select u.* from sessions s
                 join users u on u.id = s.user_id
                 where s.token_hash = $1 and s.expires_at > now() and u.deleted_at is null`,
                [tokenHash],
            );
            return rows[0] ? toUser(rows[0]) : undefined;
        },

        async deleteSession(tokenHash) {
            await db.query('delete from sessions where token_hash = $1', [tokenHash]);
        },

        async createEmailToken(tokenHash, userId, kind, ttlMs) {
            await db.query(
                `insert into email_tokens (user_id, kind, token_hash, expires_at)
                 values ($1, $2, $3, now() + ($4::text || ' milliseconds')::interval)`,
                [userId, kind, tokenHash, String(ttlMs)],
            );
        },

        async consumeEmailToken(tokenHash, kind) {
            const { rows } = await db.query<{ user_id: string; kind: string; expires_at: string; used_at: string | null }>(
                `update email_tokens set used_at = now()
                 where token_hash = $1 and kind = $2 and used_at is null and expires_at > now()
                 returning user_id, kind, expires_at, used_at`,
                [tokenHash, kind],
            );
            const row = rows[0];
            if (!row) return null;
            return {
                tokenHash,
                userId: row.user_id,
                purpose: row.kind as EmailToken['purpose'],
                expiresAt: iso(row.expires_at) ?? '',
                usedAt: iso(row.used_at),
            };
        },

        async listSites(userId) {
            const { rows } = await db.query<SiteRow>(
                `${SITE_SELECT} where s.user_id = $1 and s.deleted_at is null order by s.created_at desc`,
                [userId],
            );
            return rows.map(toSite);
        },

        async createSite(userId, hostname, verifyTokenHash) {
            const { rows } = await db.query<SiteRow>(
                `insert into sites (user_id, hostname, verify_token_hash, verify_expires_at)
                 values ($1, $2, $3, now() + interval '7 days')
                 returning *, null::smallint as score, null::char(1) as grade, null::timestamptz as last_scan_at,
                           0::int as findings_count`,
                [userId, hostname, verifyTokenHash],
            );
            return toSite(rows[0]);
        },

        async getSite(userId, siteId) {
            const { rows } = await db.query<SiteRow>(
                `${SITE_SELECT} where s.user_id = $1 and s.id = $2 and s.deleted_at is null`,
                [userId, siteId],
            );
            return rows[0] ? toSite(rows[0]) : undefined;
        },

        async findSiteByHostname(userId, hostname) {
            const { rows } = await db.query<SiteRow>(
                `${SITE_SELECT} where s.user_id = $1 and s.hostname = $2 and s.deleted_at is null`,
                [userId, hostname],
            );
            return rows[0] ? toSite(rows[0]) : undefined;
        },

        async markSiteVerified(siteId, method) {
            if (method) {
                await db.query(
                    `update sites set status = 'verified', verified_at = now(), verification_method = $2::verify_method
                     where id = $1`,
                    [siteId, method],
                );
            } else {
                await db.query("update sites set status = 'verified', verified_at = now() where id = $1", [siteId]);
            }
        },

        async regenerateVerifyToken(siteId, tokenHash) {
            await db.query(
                `update sites set verify_token_hash = $2, verify_expires_at = now() + interval '7 days' where id = $1`,
                [siteId, tokenHash],
            );
        },

        async recordVerification(siteId, method, status, evidence) {
            await db.query(
                `insert into site_verifications (site_id, method, status, evidence)
                 values ($1, $2::verify_method, $3::check_status, $4::jsonb)`,
                [siteId, method, status, JSON.stringify(evidence)],
            );
        },

        async saveScan(siteId, result) {
            const { rows } = await db.query<{ id: string }>(
                `insert into scans (site_id, status, trigger, score, grade, capped_by, engine_version, started_at, finished_at, duration_ms, request_count)
                 values ($1, $2, 'manual', $3, $4, $5, '1.0.0', $6, $7, $8, $9)
                 returning id`,
                [
                    siteId,
                    result.status === 'succeeded' ? 'succeeded' : result.status === 'partial' ? 'partial' : 'failed',
                    result.score,
                    result.grade,
                    result.cappedBy ?? null,
                    result.startedAt,
                    result.finishedAt,
                    result.durationMs,
                    result.requestCount,
                ],
            );
            const scanId = rows[0].id;

            for (const check of result.categories) {
                await db.query(
                    `insert into scan_checks (scan_id, category, status, score_awarded, score_max)
                     values ($1, $2, $3::check_status, $4, $5)
                     on conflict (scan_id, category) do nothing`,
                    [scanId, check.category, check.status, check.awarded, check.max],
                );
            }

            for (const finding of result.findings) {
                await db.query(
                    `insert into findings (scan_id, site_id, code, category, severity, title_ar, detail, evidence, last_seen_scan)
                     values ($1, $2, $3, $4, $5::severity, $6, $7::jsonb, $8::jsonb, $1)`,
                    [
                        scanId,
                        siteId,
                        finding.code,
                        finding.category,
                        finding.severity,
                        finding.title,
                        JSON.stringify(finding.detail ?? {}),
                        JSON.stringify(finding.evidence ?? {}),
                    ],
                );
            }

            await db.query(
                `update sites set next_scan_at = now() + (scan_interval_days || ' days')::interval where id = $1`,
                [siteId],
            );
        },

        async getLatestScan(userId, siteId) {
            const { rows } = await db.query<ScanRow>(
                `select sc.*, s.hostname from scans sc
                 join sites s on s.id = sc.site_id
                 where sc.site_id = $1 and s.user_id = $2 and s.deleted_at is null
                   and sc.status in ('succeeded', 'partial')
                 order by sc.finished_at desc nulls last limit 1`,
                [siteId, userId],
            );
            const scan = rows[0];
            if (!scan) return undefined;

            const checks = await db.query<CheckRow>('select * from scan_checks where scan_id = $1', [scan.id]);
            const findings = await db.query<FindingRow>('select * from findings where scan_id = $1 order by code', [scan.id]);

            const categories = checks.rows.map((check) => ({
                category: check.category as Category,
                status: check.status,
                awarded: check.score_awarded,
                max: check.score_max,
            }));
            const measured = categories.filter((item) => item.status !== 'error' && item.status !== 'skipped');

            return {
                host: scan.hostname,
                status: scan.status === 'succeeded' ? 'succeeded' : 'partial',
                startedAt: iso(scan.started_at) ?? '',
                finishedAt: iso(scan.finished_at) ?? '',
                durationMs: scan.duration_ms ?? 0,
                requestCount: scan.request_count ?? 0,
                categories,
                findings: findings.rows.map((row) => ({
                    code: row.code,
                    category: row.category as Category,
                    severity: row.severity,
                    title: row.title_ar,
                    detail: row.detail ?? {},
                    evidence: row.evidence ?? {},
                })),
                score: scan.score,
                grade: scan.grade,
                cappedBy: scan.capped_by,
                provisional: measured.length < 4,
            };
        },

        async listScanHistory(userId, siteId, limit = 12) {
            const { rows } = await db.query<{ score: number; grade: Grade; finished_at: string | Date }>(
                `select sc.score, sc.grade, sc.finished_at from scans sc
                 join sites s on s.id = sc.site_id
                 where sc.site_id = $1 and s.user_id = $2 and sc.score is not null and sc.grade is not null
                 order by sc.finished_at desc limit $3`,
                [siteId, userId, limit],
            );
            return rows
                .map((row) => ({ score: row.score, grade: row.grade, at: iso(row.finished_at) ?? '' }))
                .reverse();
        },
    };
}

function withCounts(site: ApiSite): ApiSite {
    return { ...site, findingsCount: site.scan?.findings.length ?? 0 };
}

export function createMemoryRepo(store: {
    createUser: (email: string, hash: string) => User;
    findUserByEmail: (email: string) => User | undefined;
    findUserById: (id: string) => User | undefined;
    markEmailVerified: (id: string) => void;
    createSession: (hash: string, userId: string, ttl: number) => unknown;
    findSessionUser: (hash: string) => User | undefined;
    deleteSession: (hash: string) => void;
    createEmailToken: (hash: string, userId: string, kind: EmailToken['purpose'], ttl: number) => unknown;
    consumeEmailToken: (hash: string, kind: EmailToken['purpose']) => EmailToken | null;
    listSitesForUser: (userId: string) => ApiSite[];
    createApiSite: (userId: string, hostname: string, token: string) => ApiSite;
    getSiteForUser: (userId: string, siteId: string) => ApiSite | undefined;
    findSiteByHostname: (userId: string, hostname: string) => ApiSite | undefined;
    markSiteVerified: (site: ApiSite, method?: ApiSite['verificationMethod']) => void;
    saveApiScan: (site: ApiSite, result: ScanResult) => void;
    findAnySite: (siteId: string) => ApiSite | undefined;
}): Repo {
    return {
        createUser: async (email, hash) => store.createUser(email, hash),
        findUserByEmail: async (email) => store.findUserByEmail(email),
        findUserById: async (id) => store.findUserById(id),
        markEmailVerified: async (id) => store.markEmailVerified(id),
        createSession: async (hash, userId, ttl) => void store.createSession(hash, userId, ttl),
        findSessionUser: async (hash) => store.findSessionUser(hash),
        deleteSession: async (hash) => store.deleteSession(hash),
        createEmailToken: async (hash, userId, kind, ttl) => void store.createEmailToken(hash, userId, kind, ttl),
        consumeEmailToken: async (hash, kind) => store.consumeEmailToken(hash, kind),
        listSites: async (userId) => store.listSitesForUser(userId).map(withCounts),
        createSite: async (userId, hostname, token) => store.createApiSite(userId, hostname, token),
        getSite: async (userId, siteId) => {
            const site = store.getSiteForUser(userId, siteId);
            return site ? withCounts(site) : undefined;
        },
        findSiteByHostname: async (userId, hostname) => store.findSiteByHostname(userId, hostname),
        markSiteVerified: async (siteId, method) => {
            const site = store.findAnySite(siteId);
            if (site) store.markSiteVerified(site, method);
        },
        regenerateVerifyToken: async (siteId, tokenHash) => {
            const site = store.findAnySite(siteId);
            if (site) {
                site.verificationToken = tokenHash;
                site.verifyExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
            }
        },
        recordVerification: async () => {
            // في الذاكرة مفيش جدول تدقيق؛ السجل الحقيقي في site_verifications على Postgres.
        },
        saveScan: async (siteId, result) => {
            const site = store.findAnySite(siteId);
            if (site) store.saveApiScan(site, result);
        },
        getLatestScan: async (_userId, siteId) => {
            const site = store.findAnySite(siteId);
            return site?.scan ?? undefined;
        },
        listScanHistory: async (_userId, siteId, limit = 12) => {
            const site = store.findAnySite(siteId);
            return (site?.history ?? []).slice(-limit);
        },
    };
}

export function randomId(): string {
    return randomUUID();
}
