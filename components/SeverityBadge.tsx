import type { Severity } from '@/lib/scanner/types';
import { SEVERITY_LABELS } from '@/lib/scanner/types';

export function SeverityBadge({ severity }: { severity: Severity }) {
    return (
        <span className={`badge badge-${severity}`}>
            <span className="severity-dot" aria-hidden />
            {SEVERITY_LABELS[severity]}
        </span>
    );
}
