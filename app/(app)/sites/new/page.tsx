import { AddSiteFlow } from '@/components/AddSiteFlow';
import { requireUser } from '@/lib/session';
import { getRepo } from '@/lib/repo-provider';
import { verificationTokenExpired } from '@/lib/onboarding';

export const metadata = { title: 'إضافة موقع — حارس' };

export default async function AddSitePage({ searchParams }: {
    searchParams: Promise<{ site?: string | string[] }>;
}) {
    const user = await requireUser();
    const { site } = await searchParams;
    // Read only the current owner's sites, keeping arbitrary IDs away from UUID
    // queries. Serialize the safe DTO, never the stored verification hash.
    const existing = typeof site === 'string' && site.length > 0 && site.length <= 64
        ? (await (await getRepo()).listSites(user.id)).find((item) => item.id === site)
        : undefined;
    return (
        <AddSiteFlow
            key={existing?.id ?? 'new'}
            user={{ email: user.email }}
            initialSite={existing ? { id: existing.id, hostname: existing.hostname, status: existing.status } : null}
            initialError={site !== undefined && !existing ? 'الموقع مش موجود أو مش متاح لحسابك.' : null}
            initialExpired={existing?.status === 'pending_verification' && verificationTokenExpired(existing.verifyExpiresAt)}
        />
    );
}
