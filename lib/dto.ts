import type { ApiSite } from './store';

/** الشكل الآمن للموقع اللي بيتبعت للواجهة: من غير أي توكن أو hash. */
export interface PublicSite {
    id: string;
    hostname: string;
    status: ApiSite['status'];
    verifiedAt: string | null;
    createdAt: string;
    lastScanAt: string | null;
    nextScanAt: string | null;
    score: number | null;
    grade: ApiSite['grade'];
    findingsCount: number;
}

export function publicSite(site: ApiSite): PublicSite {
    return {
        id: site.id,
        hostname: site.hostname,
        status: site.status,
        verifiedAt: site.verifiedAt,
        createdAt: site.createdAt,
        lastScanAt: site.lastScanAt,
        nextScanAt: site.nextScanAt ?? null,
        score: site.score,
        grade: site.grade,
        findingsCount: site.findingsCount ?? 0,
    };
}
