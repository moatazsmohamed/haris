import { demoSites, type DemoSite } from './demo';
import type { ScanResult } from './scanner/types';

/**
 * مخزن مؤقت في الذاكرة لحد ما قاعدة البيانات تدخل.
 * نفس شكل البيانات اللي هتيجي من Postgres، عشان الاستبدال يبقى في ملف واحد.
 * ملاحظة: بيرجع لأول حالة لو السيرفر اتعاد تشغيله.
 */

type Store = {
    sites: DemoSite[];
    lastError: Record<string, string | undefined>;
};

const globalStore = globalThis as unknown as { __harisStore?: Store };

function seed(): Store {
    return {
        sites: JSON.parse(JSON.stringify(demoSites)) as DemoSite[],
        lastError: {},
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

export function getSiteError(id: string): string | undefined {
    return getStore().lastError[id];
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
    delete store.lastError[siteId];
}

export function saveScanError(siteId: string, message: string): void {
    getStore().lastError[siteId] = message;
}
