/**
 * تشغيل فحص من التيرمنال:
 *   npm run scan -- mo3taz.me
 *   npm run scan -- icpc-hub.vercel.app --json
 *
 * المواقع المسموحة في التطوير بس هي مواقع صاحب المنتج.
 */
import { scanSite, DEFAULT_USER_AGENT } from '../lib/scanner/scan';
import { GRADE_LABELS } from '../lib/scanner/score';
import { CATEGORY_LABELS } from '../lib/scanner/types';

const OWN_HOSTS = (process.env.HARIS_OWN_HOSTS ?? 'mo3taz.me,icpc-hub.vercel.app')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

async function main() {
    const args = process.argv.slice(2);
    const json = args.includes('--json');
    const target = args.find((arg) => !arg.startsWith('--'));

    if (!target) {
        console.error('الاستخدام: npm run scan -- <host> [--json]');
        process.exit(1);
    }

    const result = await scanSite(target, { ownHosts: OWN_HOSTS, userAgent: DEFAULT_USER_AGENT });

    if (json) {
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    if (result.status === 'failed') {
        console.log(`فشل الفحص: ${result.host} — ${result.error}`);
        for (const finding of result.findings) console.log(`  - ${finding.code}: ${finding.title}`);
        return;
    }

    console.log(`\n${result.host}`);
    console.log(`الدرجة: ${result.score}/100 (${result.grade} — ${GRADE_LABELS[result.grade ?? 'F']})`);
    if (result.cappedBy) console.log(`اتقصّت بسبب: ${result.cappedBy}`);
    if (result.provisional) console.log('الدرجة مبدئية: أقل من أربع فئات اتقاست.');
    console.log(`الطلبات: ${result.requestCount} · المدة: ${result.durationMs}ms\n`);

    for (const category of result.categories) {
        console.log(`  ${CATEGORY_LABELS[category.category]}: ${category.awarded}/${category.max} (${category.status})`);
    }

    if (result.findings.length) {
        console.log('\nالنتائج:');
        for (const finding of result.findings) {
            console.log(`  [${finding.severity}] ${finding.code} — ${finding.title}`);
        }
    }
    console.log('');
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
