import { fail, ok } from '@/lib/api';
import { getRepo } from '@/lib/repo-provider';
import type { Repo } from '@/lib/repo';
import type { ApiSite, NotificationKind } from '@/lib/store';
import { alertMail, sendMail } from '@/lib/mailer';
import { notificationForScan } from '@/lib/notifications';
import { OWN_HOSTS } from '@/lib/scanner/constants';
import { scanSite } from '@/lib/scanner/scan';

export const maxDuration = 60;

/** تنبيه واحد: بيتسجل في الداشبورد، وبيتبعت إيميل لصاحب الموقع لو الإعدادات سامحة. */
async function notify(
    repo: Repo,
    site: ApiSite,
    kind: NotificationKind,
    payload: Record<string, unknown>,
    message: string,
) {
    await repo.createNotification(site.userId, site.id, kind, payload);
    try {
        const owner = await repo.findUserById(site.userId);
        if (owner) await sendMail({ to: owner.email, ...alertMail(site.hostname, message) });
    } catch {
        // الإيميل اختياري: التنبيه محفوظ في الداشبورد على أي حال.
    }
}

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
                const error = result.error ?? 'SCAN_FAILED';
                await notify(repo, site, 'scan_failed', { error }, `فحص ${site.hostname} فشل: ${error}`);
                results.push({ host: site.hostname, status: 'failed' });
                continue;
            }

            await repo.saveScan(site.id, result);
            await repo.incrementUsage(site.userId, 'scan');

            const notification = notificationForScan(previous, result);
            if (notification) {
                const message =
                    notification.kind === 'new_critical'
                        ? `فيه ثغرات حرجة جديدة على ${site.hostname}. راجعها في التقرير.`
                        : `درجة الأمان على ${site.hostname} نزلت من ${String(notification.payload.from)} لـ${String(notification.payload.to)}.`;
                await notify(repo, site, notification.kind, notification.payload, message);
            }
            results.push({ host: site.hostname, status: 'scanned', score: result.score });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'SCAN_FAILED';
            await notify(repo, site, 'scan_failed', { error: message }, `فحص ${site.hostname} فشل: ${message}`);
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
