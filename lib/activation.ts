import type { ApiSite, User } from './store';

export type ActivationWindow = {
    since: string;
    asOf: string;
    excludeEmails?: readonly string[];
};

export type ActivationMetrics = {
    signups: number;
    emailVerified: number;
    siteAdded: number;
    siteVerified: number;
    scoredReport: number;
};

/** Current 30-day signup cohort, not pageviews or a historical event ledger. */
export function activationWindow(now = new Date()): ActivationWindow {
    return {
        asOf: now.toISOString(),
        since: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
}

/** Memory mode exists for isolated development; reset on process restart. */
export function activationFromMemory(users: User[], sites: ApiSite[], { since, asOf, excludeEmails = [] }: ActivationWindow): ActivationMetrics {
    const metrics: ActivationMetrics = { signups: 0, emailVerified: 0, siteAdded: 0, siteVerified: 0, scoredReport: 0 };
    const exclude = new Set(excludeEmails.map((email) => email.toLowerCase()));
    const eligible = users.filter((user) =>
        user.role === 'owner' && user.createdAt >= since && user.createdAt <= asOf && !exclude.has(user.email.toLowerCase()),
    );
    const sitesByOwner = new Map<string, ApiSite[]>();
    for (const site of sites) {
        if (site.createdAt > asOf) continue;
        const current = sitesByOwner.get(site.userId) ?? [];
        current.push(site);
        sitesByOwner.set(site.userId, current);
    }
    for (const user of eligible) {
        metrics.signups++;
        if (user.emailVerified) metrics.emailVerified++;
        const owned = sitesByOwner.get(user.id) ?? [];
        if (owned.length) metrics.siteAdded++;
        const verified = owned.filter((site) => site.status === 'verified' && site.verifiedAt && site.verifiedAt <= asOf);
        if (verified.length) metrics.siteVerified++;
        if (verified.some((site) => site.history?.some((point) => point.at <= asOf))) metrics.scoredReport++;
    }
    return metrics;
}

export function activationPercent(count: number, total: number): number | null {
    return total > 0 ? Math.round(100 * count / total) : null;
}
