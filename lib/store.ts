import { demoSites, type DemoSite } from './demo';
import type { Grade, ScanResult } from './scanner/types';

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
    score: number | null;
    grade: Grade | null;
    scan: ScanResult | null;
}

type AccountStore = {
    users: User[];
    sessions: Session[];
    emailTokens: EmailToken[];
    sites: ApiSite[];
};

const accountStore = globalThis as unknown as { __harisAccounts?: AccountStore };

function accounts(): AccountStore {
    if (!accountStore.__harisAccounts) {
        accountStore.__harisAccounts = { users: [], sessions: [], emailTokens: [], sites: [] };
    }
    return accountStore.__harisAccounts;
}

/** للاختبارات بس: تصفير الحالة بين الحالات. */
export function resetAccounts(): void {
    accountStore.__harisAccounts = { users: [], sessions: [], emailTokens: [], sites: [] };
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
        createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    return user;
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
    site.scan = result;
    site.score = result.score;
    site.grade = result.grade;
    site.lastScanAt = result.finishedAt;
    site.findingsCount = result.findings.length;
    if (result.score !== null && result.grade) {
        site.history = [...(site.history ?? []), { score: result.score, grade: result.grade, at: result.finishedAt }].slice(-12);
    }
}

export function findAnySite(siteId: string): ApiSite | undefined {
    return accounts().sites.find((site) => site.id === siteId);
}
