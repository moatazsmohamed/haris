'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { scanSite } from '@/lib/scanner/scan';
import { OWN_HOSTS } from '@/lib/scanner/constants';
import { getSite, saveScan, saveScanError } from '@/lib/store';

/**
 * فحص حقيقي من الواجهة.
 * الحمايات كلها في المحرك: نطاق مش متحقق ما بيتفحصش،
 * والنطاقات المسموحة في التطوير مسجلة في lib/scanner/constants.ts.
 */
export async function runScan(formData: FormData) {
    const siteId = String(formData.get('siteId') ?? '');
    const site = getSite(siteId);

    if (!site) {
        redirect('/dashboard');
    }
    if (site.status !== 'verified') {
        saveScanError(siteId, 'SITE_NOT_VERIFIED');
        redirect(`/sites/${siteId}`);
    }

    try {
        const result = await scanSite(site.hostname, { ownHosts: OWN_HOSTS });
        if (result.status === 'failed') {
            saveScanError(siteId, result.error ?? 'SCAN_FAILED');
        } else {
            saveScan(siteId, result);
        }
    } catch (error) {
        saveScanError(siteId, error instanceof Error ? error.message : 'SCAN_FAILED');
    }

    revalidatePath('/dashboard');
    revalidatePath(`/sites/${siteId}`);
    revalidatePath(`/scans/${siteId}`);
    redirect(`/sites/${siteId}`);
}
