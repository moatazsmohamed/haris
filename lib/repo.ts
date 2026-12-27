import { randomUUID } from 'node:crypto';
import type { DbClient } from './db';
import type { ApiSite, ApiKey, AppNotification, BlockedDomain, BlockedSource, EmailToken, NotificationKind, User } from './store';
import type { Category, CheckStatus, Grade, ScanResult, ScanStatus, Severity } from './scanner/types';
import type { VerifyMethod } from './verify';
import { PLANS, type Plan, type PlanCode } from './plans';
import { activationFromMemory, type ActivationMetrics, type ActivationWindow } from './activation';
import { isReportId, reportLimit, reportSummaries, type StoredReport, type StoredReportSummary } from './report-history';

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
    updatePassword(userId: string, passwordHash: string): Promise<void>;
    deleteSessionsForUser(userId: string): Promise<void>;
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
    listStoredReports(userId: string, siteId: string, limit?: number): Promise<StoredReportSummary[]>;
    getStoredReport(userId: string, siteId: string, reportId: string): Promise<StoredReport | undefined>;
    listScanHistory(userId: string, siteId: string, limit?: number): Promise<ScanHistoryPoint[]>;
    listDueSites(nowIso: string, limit: number): Promise<ApiSite[]>;
    createNotification(userId: string, siteId: string | null, kind: NotificationKind, payload: Record<string, unknown>): Promise<void>;
    listNotifications(userId: string, limit?: number): Promise<NotificationView[]>;
    listUsers(limit?: number): Promise<User[]>;
    setUserRole(userId: string, role: User['role']): Promise<void>;
    countStats(): Promise<AdminStats>;
    activationMetrics(window: ActivationWindow): Promise<ActivationMetrics>;
    listBlocklist(): Promise<BlockedDomain[]>;
    addBlockedDomain(domain: string, reason: string, source: BlockedSource): Promise<void>;
    removeBlockedDomain(domain: string): Promise<void>;
    findBlockedDomain(host: string): Promise<string | null>;
    listRecentScans(limit?: number): Promise<RecentScan[]>;
    getPlanForUser(userId: string): Promise<Plan>;
    getUsage(userId: string, kind: 'scan' | 'api_call' | 'ai_call'): Promise<number>;
    incrementUsage(userId: string, kind: 'scan' | 'api_call' | 'ai_call'): Promise<number>;
    activateSubscription(userId: string, planCode: PlanCode, providerRef: string, periodEnd: string): Promise<void>;
    createApiKey(userId: string, name: string, prefix: string, keyHash: string, scopes?: string[]): Promise<ApiKeyView>;
    listApiKeys(userId: string): Promise<ApiKeyView[]>;
    revokeApiKey(userId: string, keyId: string): Promise<void>;
    findApiKeyByHash(keyHash: string): Promise<{ id: string; userId: string; scopes: string[] } | undefined>;
    touchApiKey(keyId: string): Promise<void>;
};

export type ApiKeyView = Omit<ApiKey, 'keyHash' | 'userId' | 'revokedAt'>;

export type NotificationView = AppNotification & { hostname: string | null };

export type AdminStats = { users: number; sites: number; scans: number; failedScans: number };

export type RecentScan = {
    id: string;
    hostname: string;
    status: string;
    score: number | null;
    finishedAt: string | null;
    error: string | null;
};

type UserRow = {
    id: string;
    email: string;
    password_hash: string;
    email_verified_at: string | Date | null;
    role: string | null;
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

type PlanRow = {
    code: PlanCode;
    name_ar: string;
    price_egp: number;
    max_sites: number;
    scans_per_month: number;
    scan_interval_days: number;
};

type ApiKeyRow = {
    id: string;
    name: string;
    prefix: string;
    scopes: string[];
    last_used_at: string | Date | null;
    created_at: string | Date;
};

function toApiKeyView(row: ApiKeyRow): ApiKeyView {
    return {
        id: row.id,
        name: row.name,
        prefix: row.prefix,
        scopes: row.scopes,
        lastUsedAt: iso(row.last_used_at),
        createdAt: iso(row.created_at) ?? '',
    };
}

function toPlan(row: PlanRow): Plan {
    return {
        code: row.code,
        nameAr: row.name_ar,
        priceEgp: row.price_egp,
        maxSites: row.max_sites,
        scansPerMonth: row.scans_per_month,
        scanIntervalDays: row.scan_interval_days,
    };
}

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
        role: row.role === 'admin' ? 'admin' : 'owner',
        createdAt: iso(row.created_at) ?? new Date().toISOString(),
    };
}

function toSite(row: SiteRow): ApiSite {    return {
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
    async function materializeReport(scan: ScanRow): Promise<ScanResult> {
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
    }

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

        async updatePassword(userId, passwordHash) {
            await db.query('update users set password_hash = $2 where id = $1', [userId, passwordHash]);
        },

        async deleteSessionsForUser(userId) {
            await db.query('delete from sessions where user_id = $1', [userId]);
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
                 order by sc.finished_at desc nulls last, sc.created_at desc, sc.id desc limit 1`,
                [siteId, userId],
            );
            return rows[0] ? materializeReport(rows[0]) : undefined;
        },

        async listStoredReports(userId, siteId, limit = 24) {
            const { rows } = await db.query<{
                id: string; status: 'succeeded' | 'partial'; finished_at: string | Date;
                score: number | null; grade: Grade | null;
            }>(
                `select sc.id, sc.status, sc.finished_at, sc.score, sc.grade
                 from scans sc join sites s on s.id = sc.site_id
                 where sc.site_id = $1 and s.user_id = $2 and s.deleted_at is null
                   and sc.status in ('succeeded', 'partial') and sc.finished_at is not null
                 order by sc.finished_at desc, sc.created_at desc, sc.id desc limit $3`,
                [siteId, userId, reportLimit(limit)],
            );
            return rows.map((row) => ({
                id: row.id, status: row.status, finishedAt: iso(row.finished_at) ?? '',
                score: row.score, grade: row.grade,
            }));
        },

        async getStoredReport(userId, siteId, reportId) {
            if (!isReportId(reportId)) return undefined;
            const { rows } = await db.query<ScanRow>(
                `select sc.*, s.hostname from scans sc join sites s on s.id = sc.site_id
                 where sc.id = $1 and sc.site_id = $2 and s.user_id = $3 and s.deleted_at is null
                   and sc.status in ('succeeded', 'partial') and sc.finished_at is not null`,
                [reportId, siteId, userId],
            );
            const row = rows[0];
            return row ? { id: row.id, result: await materializeReport(row) } : undefined;
        },

        async listScanHistory(userId, siteId, limit = 12) {
            const { rows } = await db.query<{ score: number; grade: Grade; finished_at: string | Date }>(
                `select sc.score, sc.grade, sc.finished_at from scans sc
                 join sites s on s.id = sc.site_id
                 where sc.site_id = $1 and s.user_id = $2 and s.deleted_at is null and sc.score is not null and sc.grade is not null
                 order by sc.finished_at desc limit $3`,
                [siteId, userId, limit],
            );
            return rows
                .map((row) => ({ score: row.score, grade: row.grade, at: iso(row.finished_at) ?? '' }))
                .reverse();
        },

        async listDueSites(nowIso, limit) {
            const { rows } = await db.query<SiteRow>(
                `${SITE_SELECT}
                 where s.deleted_at is null and s.status = 'verified'
                   and (s.next_scan_at is null or s.next_scan_at <= $1::timestamptz)
                 order by s.next_scan_at nulls first limit $2`,
                [nowIso, limit],
            );
            return rows.map(toSite);
        },

        async createNotification(userId, siteId, kind, payload) {
            await db.query(
                `insert into notifications (user_id, site_id, kind, payload) values ($1, $2, $3, $4::jsonb)`,
                [userId, siteId, kind, JSON.stringify(payload)],
            );
        },

        async listNotifications(userId, limit = 5) {
            const { rows } = await db.query<{
                id: string;
                site_id: string | null;
                kind: NotificationKind;
                payload: Record<string, unknown> | null;
                read_at: string | Date | null;
                created_at: string | Date;
                hostname: string | null;
            }>(
                `select n.*, s.hostname from notifications n
                 left join sites s on s.id = n.site_id
                 where n.user_id = $1 order by n.created_at desc limit $2`,
                [userId, limit],
            );
            return rows.map((row) => ({
                id: row.id,
                userId,
                siteId: row.site_id,
                kind: row.kind,
                payload: row.payload ?? {},
                readAt: iso(row.read_at),
                createdAt: iso(row.created_at) ?? '',
                hostname: row.hostname,
            }));
        },

        async listUsers(limit = 50) {
            const { rows } = await db.query<UserRow>(
                'select * from users where deleted_at is null order by created_at desc limit $1',
                [limit],
            );
            return rows.map(toUser);
        },

        async setUserRole(userId, role) {
            await db.query('update users set role = $2::user_role where id = $1', [userId, role]);
        },

        async countStats() {
            const { rows } = await db.query<{ users: number; sites: number; scans: number; failed_scans: number }>(
                `select (select count(*)::int from users where deleted_at is null) as users,
                        (select count(*)::int from sites where deleted_at is null) as sites,
                        (select count(*)::int from scans) as scans,
                        (select count(*)::int from scans where status = 'failed') as failed_scans`,
            );
            const row = rows[0];
            return { users: row.users, sites: row.sites, scans: row.scans, failedScans: row.failed_scans };
        },

        async activationMetrics({ since, asOf, excludeEmails = [] }) {
            // Aggregate from existing operational records. No event collection or
            // per-user data is returned to the admin activation panel.
            const { rows } = await db.query<ActivationMetrics>(
                `with cohort as (
                    select u.id, u.email_verified_at
                    from users u
                    where u.deleted_at is null and u.role = 'owner'
                      and u.created_at >= $1::timestamptz and u.created_at <= $2::timestamptz
                      and not (lower(u.email) = any($3::text[]))
                ), progress as (
                    select c.id,
                           c.email_verified_at <= $2::timestamptz as email_verified,
                           exists (
                               select 1 from sites s where s.user_id = c.id
                                 and s.deleted_at is null and s.status <> 'archived'
                                 and s.created_at <= $2::timestamptz
                           ) as site_added,
                           exists (
                               select 1 from sites s where s.user_id = c.id
                                 and s.deleted_at is null and s.status = 'verified'
                                 and s.created_at <= $2::timestamptz and s.verified_at <= $2::timestamptz
                           ) as site_verified,
                           exists (
                               select 1 from sites s join scans sc on sc.site_id = s.id
                               where s.user_id = c.id and s.deleted_at is null and s.status = 'verified'
                                 and s.created_at <= $2::timestamptz and s.verified_at <= $2::timestamptz
                                 and sc.status in ('succeeded', 'partial') and sc.score is not null
                                 and sc.grade is not null and sc.finished_at <= $2::timestamptz
                           ) as scored_report
                    from cohort c
                )
                select count(*)::int as "signups",
                       count(*) filter (where email_verified)::int as "emailVerified",
                       count(*) filter (where site_added)::int as "siteAdded",
                       count(*) filter (where site_verified)::int as "siteVerified",
                       count(*) filter (where scored_report)::int as "scoredReport"
                from progress`,
                [since, asOf, excludeEmails.map((email) => email.toLowerCase())],
            );
            return rows[0];
        },

        async listBlocklist() {
            const { rows } = await db.query<{
                domain: string;
                reason: string;
                source: BlockedSource;
                created_at: string | Date;
            }>('select * from domain_blocklist order by created_at desc');
            return rows.map((row) => ({
                domain: row.domain,
                reason: row.reason,
                source: row.source,
                createdAt: iso(row.created_at) ?? '',
            }));
        },

        async addBlockedDomain(domain, reason, source) {
            await db.query(
                `insert into domain_blocklist (domain, reason, source) values ($1, $2, $3::text)
                 on conflict (domain) do update set reason = excluded.reason, source = excluded.source`,
                [domain, reason, source],
            );
        },

        async removeBlockedDomain(domain) {
            await db.query('delete from domain_blocklist where domain = $1', [domain]);
        },

        async findBlockedDomain(host) {
            const { rows } = await db.query<{ domain: string }>(
                `select domain from domain_blocklist
                 where $1 = domain or $1 like '%.' || domain
                 order by length(domain) desc limit 1`,
                [host],
            );
            return rows[0]?.domain ?? null;
        },

        async listRecentScans(limit = 10) {
            const { rows } = await db.query<{
                id: string;
                hostname: string;
                status: string;
                score: number | null;
                finished_at: string | Date | null;
                error: string | null;
            }>(
                `select sc.id, s.hostname, sc.status, sc.score, sc.finished_at,
                        coalesce(sc.error_message, sc.error_code) as error
                 from scans sc join sites s on s.id = sc.site_id
                 order by sc.created_at desc limit $1`,
                [limit],
            );
            return rows.map((row) => ({
                id: row.id,
                hostname: row.hostname,
                status: row.status,
                score: row.score,
                finishedAt: iso(row.finished_at),
                error: row.error,
            }));
        },

        async getPlanForUser(userId) {
            const { rows } = await db.query<PlanRow>(
                `select p.* from plans p where p.code = coalesce((
                    select s.plan_code from subscriptions s
                    where s.user_id = $1 and s.status = 'active'
                      and (s.current_period_end is null or s.current_period_end > now())
                    order by s.created_at desc limit 1
                 ), 'free'::plan_code)`,
                [userId],
            );
            return toPlan(rows[0]);
        },

        async getUsage(userId, kind) {
            const { rows } = await db.query<{ used: number }>(
                `select used from usage_counters
                 where user_id = $1 and kind = $2 and period = date_trunc('month', now())::date`,
                [userId, kind],
            );
            return rows[0]?.used ?? 0;
        },

        async incrementUsage(userId, kind) {
            const { rows } = await db.query<{ used: number }>(
                `insert into usage_counters (user_id, kind, period, used)
                 values ($1, $2, date_trunc('month', now())::date, 1)
                 on conflict (user_id, kind, period) do update set used = usage_counters.used + 1
                 returning used`,
                [userId, kind],
            );
            return rows[0].used;
        },

        async activateSubscription(userId, planCode, providerRef, periodEnd) {
            await db.query(`update subscriptions set status = 'canceled' where user_id = $1 and status = 'active'`, [userId]);
            await db.query(
                `insert into subscriptions (user_id, plan_code, status, provider, provider_ref, current_period_end)
                 values ($1, $2::plan_code, 'active', 'paymob', $3, $4::timestamptz)`,
                [userId, planCode, providerRef, periodEnd],
            );
        },

        async createApiKey(userId, name, prefix, keyHash, scopes = ['read']) {
            const { rows } = await db.query<ApiKeyRow>(
                `insert into api_keys (user_id, name, prefix, key_hash, scopes)
                 values ($1, $2, $3, $4, $5::text[])
                 returning id, name, prefix, scopes, last_used_at, created_at`,
                [userId, name, prefix, keyHash, scopes],
            );
            return toApiKeyView(rows[0]);
        },

        async listApiKeys(userId) {
            const { rows } = await db.query<ApiKeyRow>(
                `select id, name, prefix, scopes, last_used_at, created_at
                 from api_keys where user_id = $1 and revoked_at is null
                 order by created_at desc`,
                [userId],
            );
            return rows.map(toApiKeyView);
        },

        async revokeApiKey(userId, keyId) {
            await db.query('update api_keys set revoked_at = now() where id = $1 and user_id = $2', [keyId, userId]);
        },

        async findApiKeyByHash(keyHash) {
            const { rows } = await db.query<{ id: string; user_id: string; scopes: string[] }>(
                'select id, user_id, scopes from api_keys where key_hash = $1 and revoked_at is null',
                [keyHash],
            );
            const row = rows[0];
            return row ? { id: row.id, userId: row.user_id, scopes: row.scopes } : undefined;
        },

        async touchApiKey(keyId) {
            await db.query('update api_keys set last_used_at = now() where id = $1', [keyId]);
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
    updateUserPassword: (id: string, hash: string) => void;
    deleteSessionsForUser: (id: string) => void;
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
    listAllSites: () => ApiSite[];
    createNotification: (
        userId: string,
        siteId: string | null,
        kind: NotificationKind,
        payload: Record<string, unknown>,
    ) => AppNotification;
    listNotificationsForUser: (userId: string, limit?: number) => AppNotification[];
    listUsers: () => User[];
    setUserRole: (userId: string, role: User['role']) => void;
    listBlocklist: () => BlockedDomain[];
    addBlockedDomain: (domain: string, reason: string, source: BlockedSource) => BlockedDomain;
    removeBlockedDomain: (domain: string) => void;
    findBlockedDomain: (host: string) => string | null;
    getActiveSubscription: (userId: string) => { planCode: PlanCode } | undefined;
    setSubscription: (userId: string, planCode: PlanCode, providerRef: string | null, periodEnd: string | null) => unknown;
    getMonthlyUsage: (userId: string, kind: 'scan' | 'api_call' | 'ai_call') => number;
    incrementMonthlyUsage: (userId: string, kind: 'scan' | 'api_call' | 'ai_call') => number;
    createApiKey: (userId: string, name: string, prefix: string, keyHash: string, scopes?: string[]) => ApiKey;
    listApiKeysForUser: (userId: string) => ApiKey[];
    revokeApiKey: (userId: string, keyId: string) => void;
    findApiKeyByHash: (hash: string) => ApiKey | undefined;
    touchApiKey: (keyId: string) => void;
}): Repo {
    return {
        createUser: async (email, hash) => store.createUser(email, hash),
        findUserByEmail: async (email) => store.findUserByEmail(email),
        findUserById: async (id) => store.findUserById(id),
        markEmailVerified: async (id) => store.markEmailVerified(id),
        updatePassword: async (id, hash) => store.updateUserPassword(id, hash),
        deleteSessionsForUser: async (id) => store.deleteSessionsForUser(id),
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
        getLatestScan: async (userId, siteId) => {
            const site = store.getSiteForUser(userId, siteId);
            const latest = reportSummaries(site?.reports ?? [], 1)[0];
            if (latest) return site?.reports?.find((report) => report.id === latest.id)?.result;
            return site?.scan?.status !== 'failed' ? site?.scan ?? undefined : undefined;
        },
        listStoredReports: async (userId, siteId, limit = 24) => {
            const site = store.getSiteForUser(userId, siteId);
            return reportSummaries(site?.reports ?? [], limit);
        },
        getStoredReport: async (userId, siteId, reportId) => {
            if (!isReportId(reportId)) return undefined;
            return store.getSiteForUser(userId, siteId)?.reports?.find((report) => report.id === reportId);
        },
        listScanHistory: async (userId, siteId, limit = 12) => {
            const site = store.getSiteForUser(userId, siteId);
            return (site?.history ?? []).slice(-limit);
        },
        listDueSites: async (nowIso, limit) =>
            store
                .listAllSites()
                .filter((site) => site.status === 'verified' && (!site.nextScanAt || site.nextScanAt <= nowIso))
                .slice(0, limit),
        createNotification: async (userId, siteId, kind, payload) =>
            void store.createNotification(userId, siteId, kind, payload),
        listNotifications: async (userId, limit = 5) =>
            store.listNotificationsForUser(userId, limit).map((notification) => ({
                ...notification,
                hostname: notification.siteId ? (store.findAnySite(notification.siteId)?.hostname ?? null) : null,
            })),
        listUsers: async () => store.listUsers(),
        setUserRole: async (userId, role) => store.setUserRole(userId, role),
        countStats: async () => {
            const sites = store.listAllSites();
            const scanned = sites.filter((site) => site.scan);
            return {
                users: store.listUsers().length,
                sites: sites.length,
                scans: scanned.reduce((sum, site) => sum + (site.history?.length ?? 0), 0),
                failedScans: 0,
            };
        },
        activationMetrics: async (window) => activationFromMemory(store.listUsers(), store.listAllSites(), window),
        listBlocklist: async () => store.listBlocklist(),
        addBlockedDomain: async (domain, reason, source) => void store.addBlockedDomain(domain, reason, source),
        removeBlockedDomain: async (domain) => store.removeBlockedDomain(domain),
        findBlockedDomain: async (host) => store.findBlockedDomain(host),
        listRecentScans: async (limit = 10) =>
            store
                .listAllSites()
                .filter((site) => site.scan)
                .map((site) => ({
                    id: site.id,
                    hostname: site.hostname,
                    status: site.scan?.status ?? 'unknown',
                    score: site.scan?.score ?? null,
                    finishedAt: site.scan?.finishedAt ?? null,
                    error: site.scan?.error ?? null,
                }))
                .sort((a, b) => String(b.finishedAt).localeCompare(String(a.finishedAt)))
                .slice(0, limit),
        getPlanForUser: async (userId) => PLANS[store.getActiveSubscription(userId)?.planCode ?? 'free'],
        getUsage: async (userId, kind) => store.getMonthlyUsage(userId, kind),
        incrementUsage: async (userId, kind) => store.incrementMonthlyUsage(userId, kind),
        activateSubscription: async (userId, planCode, providerRef, periodEnd) =>
            void store.setSubscription(userId, planCode, providerRef, periodEnd),
        createApiKey: async (userId, name, prefix, keyHash, scopes) =>
            keyView(store.createApiKey(userId, name, prefix, keyHash, scopes)),
        listApiKeys: async (userId) => store.listApiKeysForUser(userId).map(keyView),
        revokeApiKey: async (userId, keyId) => store.revokeApiKey(userId, keyId),
        findApiKeyByHash: async (hash) => {
            const key = store.findApiKeyByHash(hash);
            return key ? { id: key.id, userId: key.userId, scopes: key.scopes } : undefined;
        },
        touchApiKey: async (keyId) => store.touchApiKey(keyId),
    };
}

function keyView(key: ApiKey): ApiKeyView {
    return {
        id: key.id,
        name: key.name,
        prefix: key.prefix,
        scopes: key.scopes,
        lastUsedAt: key.lastUsedAt,
        createdAt: key.createdAt,
    };
}

export function randomId(): string {
    return randomUUID();
}
