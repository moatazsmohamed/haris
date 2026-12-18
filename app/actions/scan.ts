'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { scanSite } from '@/lib/scanner/scan';
import { OWN_HOSTS } from '@/lib/scanner/constants';
import { getRepo } from '@/lib/repo-provider';
import { requireUser } from '@/lib/session';
import { rateLimit } from '@/lib/rate-limit';

/**
 * فحص حقيقي من الواجهة بالجلسة الحقيقية.
 * الحمايات: الموقع لازم يكون بتاع المستخدم ومتحقق، وفيه حد معدل للفحص،
 * والمحرك نفسه بيرفض النطاقات الداخلية ويتبع تحويلات نفس النطاق بس.
 */
export async function runScan(formData: FormData) {
    const user = await requireUser();
    const siteId = String(formData.get('siteId') ?? '');

    const repo = await getRepo();
    const site = await repo.getSite(user.id, siteId);
    if (!site) redirect('/dashboard');
    if (site.status !== 'verified') redirect(`/sites/${siteId}?scanError=SITE_NOT_VERIFIED`);

    const limit = rateLimit(`scan:${user.id}:${siteId}`, 10, 60 * 60 * 1000);
    if (!limit.ok) redirect(`/sites/${siteId}?scanError=RATE_LIMITED`);

    const [plan, used] = await Promise.all([repo.getPlanForUser(user.id), repo.getUsage(user.id, 'scan')]);
    if (used >= plan.scansPerMonth) redirect(`/sites/${siteId}?scanError=PLAN_LIMIT`);

    if (await repo.findBlockedDomain(site.hostname)) redirect(`/sites/${siteId}?scanError=DOMAIN_BLOCKED`);
    const blocklist = (await repo.listBlocklist()).map((item) => item.domain);

    let result;
    try {
        result = await scanSite(site.hostname, { ownHosts: [...OWN_HOSTS, site.hostname], blocklist });
    } catch (error) {
        const code = error instanceof Error ? error.message : 'SCAN_FAILED';
        redirect(`/sites/${siteId}?scanError=${encodeURIComponent(code)}`);
    }

    if (result.status === 'failed') {
        redirect(`/sites/${siteId}?scanError=${encodeURIComponent(result.error ?? 'SCAN_FAILED')}`);
    }

    await repo.saveScan(siteId, result);
    await repo.incrementUsage(user.id, 'scan');
    revalidatePath('/dashboard');
    revalidatePath(`/sites/${siteId}`);
    revalidatePath(`/scans/${siteId}`);
    redirect(`/scans/${siteId}`);
}
