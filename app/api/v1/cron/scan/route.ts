import { fail, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo-provider';
import { notificationForScan } from '@/lib/notifications';
import { OWN_HOSTS } from '@/lib/scanner/constants';
import { scanSite } from '@/lib/scanner/scan';

export const maxDuration = 60;

/**
 * مسار الفحص المجدول: بيتنادى من cron (Vercel Cron أو أي جدولة) بسر في الهيدر.
 * بيفحص المواقع اللي ميعادها جه، ويسجّل تنبيه لو الدرجة نزلت أو فيه ثغرة حرجة جديدة.
 */
async function run(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (secret) {
        const header = request.headers.get('authorization') ?? '';
        const token = header.replace(/^Bearer\s+/i, '') || request.headers.get('x-cron-secret') || '';
        if (token !== secret) return fail('UNAUTHORIZED', 401, 'سر الكرون غلط.');
    } else if (process.env.NODE_ENV === 'production') {
        return fail('UNAUTHORIZED', 401, 'CRON_SECRET لازم يتظبط في الإنتاج.');
    }

    const repo = await getRepo();
    // الدفعة صغيرة عشان تخلص في مدة الدالة القصوى.
    const due = await repo.listDueSites(new Date().toISOString(), 2);
    const blocklist = (await repo.listBlocklist()).map((item) => item.domain);
    const results: { host: string; status: 'scanned' | 'failed' | 'blocked' | 'skipped'; score?: number | null }[] = [];

    for (const site of due) {
        if (blocklist.some((domain) => site.hostname === domain || site.hostname.endsWith(`.${domain}`))) {
            results.push({ host: site.hostname, status: 'blocked' });
            continue;
        }

        const [plan, used] = await Promise.all([repo.getPlanForUser(site.userId), repo.getUsage(site.userId, 'scan')]);
        if (used >= plan.scansPerMonth) {
            results.push({ host: site.hostname, status: 'skipped' });
            continue;
        }

        const previous = await repo.getLatestScan(site.userId, site.id);
        try {
            const result = await scanSite(site.hostname, { ownHosts: [...OWN_HOSTS, site.hostname], blocklist });
            if (result.status === 'failed') {
                await repo.createNotification(site.userId, site.id, 'scan_failed', {
                    error: result.error ?? 'SCAN_FAILED',
                });
                results.push({ host: site.hostname, status: 'failed' });
                continue;
            }

            await repo.saveScan(site.id, result);
            await repo.incrementUsage(site.userId, 'scan');

            const notification = notificationForScan(previous, result);
            if (notification) {
                await repo.createNotification(site.userId, site.id, notification.kind, notification.payload);
            }
            results.push({ host: site.hostname, status: 'scanned', score: result.score });
        } catch (error) {
            await repo.createNotification(site.userId, site.id, 'scan_failed', {
                error: error instanceof Error ? error.message : 'SCAN_FAILED',
            });
            results.push({ host: site.hostname, status: 'failed' });
        }
    }

    return ok({ due: due.length, results });
}

export async function GET(request: Request) {
    return run(request);
}

export async function POST(request: Request) {
    return run(request);
}
