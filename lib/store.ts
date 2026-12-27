import { demoSites, type DemoSite } from './demo';
import type { Grade, ScanResult } from './scanner/types';
import type { PlanCode } from './plans';

/**
 * مخزن مؤقت في الذاكرة لحد ما قاعدة البيانات تدخل.
 * نفس شكل البيانات اللي هتيجي من Postgres، عشان الاستبدال يبقى في ملف واحد.
 * ملاحظة: بيرجع لأول حالة لو السيرفر اتعاد تشغيله.
 */

type Store = {
    sites: DemoSite[];
};

const globalStore = globalThis as unknown as { __harisStore?: Store };

function seed(): Store {
    return {
        sites: JSON.parse(JSON.stringify(demoSites)) as DemoSite[],
    };
}

export function getStore(): Store {
    if (!globalStore.__harisStore) globalStore.__harisStore = seed();
    return globalStore.__harisStore;
}

export function listSites(): DemoSite[] {
    return getStore().sites;
}

export function getSite(id: string): DemoSite | undefined {
    return getStore().sites.find((site) => site.id === id);
}

export function saveScan(siteId: string, result: ScanResult): void {
    const store = getStore();
    const site = store.sites.find((item) => item.id === siteId);
    if (!site) return;

    site.scan = result;
    site.score = result.score;
    site.grade = result.grade;
    site.lastScanAt = result.finishedAt;
    if (result.score !== null) {
        site.history = [...site.history, { score: result.score, at: result.finishedAt }].slice(-12);
    }
}

// ---------------------------------------------------------------------------
// المستخدمون والجلسات والمواقع — نفس الشكل اللي هتيجي من Postgres في db/schema.sql
// ---------------------------------------------------------------------------

export interface User {
    id: string;
    email: string;
    passwordHash: string;
    emailVerified: boolean;
    role: 'owner' | 'admin';
    createdAt: string;
}

export interface Session {
    tokenHash: string;
    userId: string;
    createdAt: string;
    expiresAt: string;
    lastSeenAt: string;
}

export interface EmailToken {
    tokenHash: string;
    userId: string;
    purpose: 'verify_email' | 'reset_password';
    expiresAt: string;
    usedAt: string | null;
}

export interface ApiSite {
    id: string;
    userId: string;
    hostname: string;
    status: 'pending_verification' | 'verified';
    /** sha256 للتوكن — التوكن نفسه مش بيتخزن. */
    verificationToken: string;
    verifyExpiresAt?: string;
    verificationMethod?: 'dns_txt' | 'html_file' | 'meta_tag' | null;
    createdAt: string;
    verifiedAt: string | null;
    lastScanAt: string | null;
    nextScanAt?: string | null;
    findingsCount?: number;
    history?: { score: number; grade: Grade; at: string }[];
    /** In-memory development only; production reports are already stored in scans/checks/findings. */
    reports?: { id: string; result: ScanResult }[];
    score: number | null;
    grade: Grade | null;
    scan: ScanResult | null;
}

type AccountStore = {
    users: User[];
    sessions: Session[];
    emailTokens: EmailToken[];
    sites: ApiSite[];
    notifications: AppNotification[];
    blocklist: BlockedDomain[];
    subscriptions: SubscriptionRow[];
    usage: UsageRow[];
    apiKeys: ApiKey[];
};

const accountStore = globalThis as unknown as { __harisAccounts?: AccountStore };

function accounts(): AccountStore {
    if (!accountStore.__harisAccounts) {
        accountStore.__harisAccounts = {
            users: [],
            sessions: [],
            emailTokens: [],
            sites: [],
            notifications: [],
            blocklist: [],
            subscriptions: [],
            usage: [],
            apiKeys: [],
        };
    }
    return accountStore.__harisAccounts;
}

/** للاختبارات بس: تصفير الحالة بين الحالات. */
export function resetAccounts(): void {
    accountStore.__harisAccounts = {
        users: [],
        sessions: [],
        emailTokens: [],
        sites: [],
        notifications: [],
        blocklist: [],
        subscriptions: [],
        usage: [],
        apiKeys: [],
    };
}

function newId(prefix: string): string {
    return `${prefix}_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 22)}`;
}

export function createUser(email: string, passwordHash: string): User {
    const store = accounts();
    const user: User = {
        id: newId('usr'),
        email,
        passwordHash,
        emailVerified: false,
        role: 'owner',
        createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    return user;
}

export function listUsers(): User[] {
    return accounts().users;
}

export function setUserRole(userId: string, role: User['role']): void {
    const user = findUserById(userId);
    if (user) user.role = role;
}

export function findUserByEmail(email: string): User | undefined {
    return accounts().users.find((user) => user.email === email);
}

export function findUserById(id: string): User | undefined {
    return accounts().users.find((user) => user.id === id);
}

export function markEmailVerified(userId: string): void {
    const user = findUserById(userId);
    if (user) user.emailVerified = true;
}

export function updateUserPassword(userId: string, passwordHash: string): void {
    const user = findUserById(userId);
    if (user) user.passwordHash = passwordHash;
}

export function deleteSessionsForUser(userId: string): void {
    const store = accounts();
    store.sessions = store.sessions.filter((session) => session.userId !== userId);
}

export function createSession(tokenHash: string, userId: string, ttlMs: number): Session {
    const now = Date.now();
    const session: Session = {
        tokenHash,
        userId,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + ttlMs).toISOString(),
        lastSeenAt: new Date(now).toISOString(),
    };
    accounts().sessions.push(session);
    return session;
}

export function findSessionUser(tokenHash: string): User | undefined {
    const session = accounts().sessions.find((item) => item.tokenHash === tokenHash);
    if (!session) return undefined;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
        deleteSession(tokenHash);
        return undefined;
    }
    return findUserById(session.userId);
}

export function touchSession(tokenHash: string): void {
    const session = accounts().sessions.find((item) => item.tokenHash === tokenHash);
    if (session) session.lastSeenAt = new Date().toISOString();
}

export function deleteSession(tokenHash: string): void {
    const store = accounts();
    store.sessions = store.sessions.filter((item) => item.tokenHash !== tokenHash);
}

export function createEmailToken(tokenHash: string, userId: string, purpose: EmailToken['purpose'], ttlMs: number): EmailToken {
    const token: EmailToken = {
        tokenHash,
        userId,
        purpose,
        expiresAt: new Date(Date.now() + ttlMs).toISOString(),
        usedAt: null,
    };
    accounts().emailTokens.push(token);
    return token;
}

export function consumeEmailToken(tokenHash: string, purpose: EmailToken['purpose']): EmailToken | null {
    const token = accounts().emailTokens.find((item) => item.tokenHash === tokenHash && item.purpose === purpose);
    if (!token || token.usedAt) return null;
    if (new Date(token.expiresAt).getTime() <= Date.now()) return null;
    token.usedAt = new Date().toISOString();
    return token;
}

export function listSitesForUser(userId: string): ApiSite[] {
    return accounts().sites.filter((site) => site.userId === userId);
}

export function createApiSite(userId: string, hostname: string, verificationToken: string): ApiSite {
    const site: ApiSite = {
        id: newId('site'),
        userId,
        hostname,
        status: 'pending_verification',
        verificationToken,
        verifyExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        verifiedAt: null,
        lastScanAt: null,
        history: [],
        score: null,
        grade: null,
        scan: null,
    };
    accounts().sites.push(site);
    return site;
}

export function getSiteForUser(userId: string, siteId: string): ApiSite | undefined {
    return accounts().sites.find((site) => site.id === siteId && site.userId === userId);
}

export function findSiteByHostname(userId: string, hostname: string): ApiSite | undefined {
    return accounts().sites.find((site) => site.userId === userId && site.hostname === hostname);
}

export function markSiteVerified(site: ApiSite, method?: ApiSite['verificationMethod']): void {
    site.status = 'verified';
    site.verifiedAt = new Date().toISOString();
    if (method) site.verificationMethod = method;
}

export function saveApiScan(site: ApiSite, result: ScanResult): void {
    if (result.status !== 'failed' && result.finishedAt) {
        site.reports = [...(site.reports ?? []), { id: globalThis.crypto.randomUUID(), result: structuredClone(result) }].slice(-50);
    }
    site.scan = result;
    site.score = result.score;
    site.grade = result.grade;
    site.lastScanAt = result.finishedAt;
    site.findingsCount = result.findings.length;
    site.nextScanAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    if (result.score !== null && result.grade) {
        site.history = [...(site.history ?? []), { score: result.score, grade: result.grade, at: result.finishedAt }].slice(-12);
    }
}

// ---------------------------------------------------------------------------
// التنبيهات
// ---------------------------------------------------------------------------

export type NotificationKind = 'score_drop' | 'new_critical' | 'scan_failed' | 'verify_ok';

export interface AppNotification {
    id: string;
    userId: string;
    siteId: string | null;
    kind: NotificationKind;
    payload: Record<string, unknown>;
    readAt: string | null;
    createdAt: string;
}

export function createNotification(
    userId: string,
    siteId: string | null,
    kind: NotificationKind,
    payload: Record<string, unknown> = {},
): AppNotification {
    const notification: AppNotification = {
        id: newId('ntf'),
        userId,
        siteId,
        kind,
        payload,
        readAt: null,
        createdAt: new Date().toISOString(),
    };
    accounts().notifications.push(notification);
    return notification;
}

export function listNotificationsForUser(userId: string, limit = 5): AppNotification[] {
    return accounts()
        .notifications.filter((item) => item.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
}

// ---------------------------------------------------------------------------
// قائمة منع النطاقات
// ---------------------------------------------------------------------------

export type BlockedSource = 'owner_request' | 'platform' | 'legal' | 'abuse';

export interface BlockedDomain {
    domain: string;
    reason: string;
    source: BlockedSource;
    createdAt: string;
}

export function listBlocklist(): BlockedDomain[] {
    return accounts().blocklist;
}

export function addBlockedDomain(domain: string, reason: string, source: BlockedSource = 'owner_request'): BlockedDomain {
    const store = accounts();
    const existing = store.blocklist.find((item) => item.domain === domain);
    if (existing) return existing;
    const entry: BlockedDomain = { domain, reason, source, createdAt: new Date().toISOString() };
    store.blocklist.push(entry);
    return entry;
}

export function removeBlockedDomain(domain: string): void {
    const store = accounts();
    store.blocklist = store.blocklist.filter((item) => item.domain !== domain);
}

/** بيطابق النطاق نفسه أو أي نطاق فرعي تحته. */
export function findBlockedDomain(host: string): string | null {
    const match = accounts().blocklist.find(
        (item) => host === item.domain || host.endsWith(`.${item.domain}`),
    );
    return match?.domain ?? null;
}

// ---------------------------------------------------------------------------
// الاشتراكات والحصص
// ---------------------------------------------------------------------------

export interface SubscriptionRow {
    id: string;
    userId: string;
    planCode: PlanCode;
    status: 'active' | 'canceled';
    provider: string;
    providerRef: string | null;
    currentPeriodEnd: string | null;
    createdAt: string;
}

export interface UsageRow {
    userId: string;
    kind: 'scan' | 'api_call' | 'ai_call';
    /** الشهر بصيغة YYYY-MM */
    period: string;
    used: number;
}

export function currentPeriod(): string {
    return new Date().toISOString().slice(0, 7);
}

export function getActiveSubscription(userId: string): SubscriptionRow | undefined {
    return accounts().subscriptions.find((item) => item.userId === userId && item.status === 'active');
}

export function setSubscription(
    userId: string,
    planCode: PlanCode,
    providerRef: string | null,
    currentPeriodEnd: string | null,
): SubscriptionRow {
    const store = accounts();
    for (const item of store.subscriptions) {
        if (item.userId === userId && item.status === 'active') item.status = 'canceled';
    }
    const row: SubscriptionRow = {
        id: newId('sub'),
        userId,
        planCode,
        status: 'active',
        provider: 'paymob',
        providerRef,
        currentPeriodEnd,
        createdAt: new Date().toISOString(),
    };
    store.subscriptions.push(row);
    return row;
}

export function getMonthlyUsage(userId: string, kind: UsageRow['kind']): number {
    const period = currentPeriod();
    return (
        accounts().usage.find(
            (item) => item.userId === userId && item.kind === kind && item.period === period,
        )?.used ?? 0
    );
}

export function incrementMonthlyUsage(userId: string, kind: UsageRow['kind']): number {
    const store = accounts();
    const period = currentPeriod();
    let row = store.usage.find(
        (item) => item.userId === userId && item.kind === kind && item.period === period,
    );
    if (!row) {
        row = { userId, kind, period, used: 0 };
        store.usage.push(row);
    }
    row.used += 1;
    return row.used;
}

// ---------------------------------------------------------------------------
// مفاتيح الـAPI
// ---------------------------------------------------------------------------

export interface ApiKey {
    id: string;
    userId: string;
    name: string;
    prefix: string;
    keyHash: string;
    scopes: string[];
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
}

export function createApiKey(
    userId: string,
    name: string,
    prefix: string,
    keyHash: string,
    scopes: string[] = ['read'],
): ApiKey {
    const key: ApiKey = {
        id: newId('key'),
        userId,
        name,
        prefix,
        keyHash,
        scopes,
        lastUsedAt: null,
        revokedAt: null,
        createdAt: new Date().toISOString(),
    };
    accounts().apiKeys.push(key);
    return key;
}

export function listApiKeysForUser(userId: string): ApiKey[] {
    return accounts()
        .apiKeys.filter((key) => key.userId === userId && !key.revokedAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function revokeApiKey(userId: string, keyId: string): void {
    const key = accounts().apiKeys.find((item) => item.id === keyId && item.userId === userId);
    if (key) key.revokedAt = new Date().toISOString();
}

export function findApiKeyByHash(keyHash: string): ApiKey | undefined {
    return accounts().apiKeys.find((key) => key.keyHash === keyHash && !key.revokedAt);
}

export function touchApiKey(keyId: string): void {
    const key = accounts().apiKeys.find((item) => item.id === keyId);
    if (key) key.lastUsedAt = new Date().toISOString();
}

export function findAnySite(siteId: string): ApiSite | undefined {
    return accounts().sites.find((site) => site.id === siteId);
}

export function listAllSites(): ApiSite[] {
    return accounts().sites;
}
