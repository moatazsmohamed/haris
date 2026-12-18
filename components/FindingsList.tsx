'use client';

import { useId, useMemo, useState } from 'react';
import { RULES_BY_CODE } from '@/lib/scanner/rules';
import {
    CATEGORY_LABELS,
    SEVERITY_LABELS,
    SEVERITY_ORDER,
    type Finding,
    type Severity,
} from '@/lib/scanner/types';
import { SeverityBadge } from './SeverityBadge';
import { IconCheckCircle, IconChevron, IconCopy } from './icons';

function FindingRow({ finding }: { finding: Finding }) {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const bodyId = useId();
    const rule = RULES_BY_CODE[finding.code];

    const copyEvidence = async () => {
        const text = JSON.stringify(finding.evidence ?? {}, null, 2);
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="finding">
            <button
                type="button"
                className="finding-head"
                aria-expanded={open}
                aria-controls={bodyId}
                onClick={() => setOpen((value) => !value)}
            >
                <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="finding-title">{finding.title}</span>
                    <span className="finding-meta">
                        <SeverityBadge severity={finding.severity} />
                        <span className="badge badge-neutral">{CATEGORY_LABELS[finding.category]}</span>
                        <span className="finding-code">{finding.code}</span>
                    </span>
                </span>
                <IconChevron size={18} className="finding-chevron" />
            </button>

            <div className="finding-body" id={bodyId} hidden={!open}>
                {rule ? (
                    <>
                        <h4>ليه مهمة</h4>
                        <p>{rule.why}</p>
                        <h4>خطوات الإصلاح</h4>
                        <ol className="steps" style={{ marginTop: 8 }}>
                            {rule.steps.map((step) => (
                                <li key={step}>{step}</li>
                            ))}
                        </ol>
                    </>
                ) : null}

                <h4>الدليل اللي اتقاس</h4>
                <pre className="evidence">{JSON.stringify(finding.detail ?? {}, null, 2)}</pre>
                <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={copyEvidence}
                    style={{ marginTop: 8 }}
                >
                    <IconCopy size={15} />
                    {copied ? 'اتنسخ' : 'انسخ الدليل'}
                </button>
            </div>
        </div>
    );
}

export function FindingsList({ findings }: { findings: Finding[] }) {
    const [filter, setFilter] = useState<Severity | 'all'>('all');

    const grouped = useMemo(() => {
        const counts = new Map<Severity, number>();
        for (const finding of findings) counts.set(finding.severity, (counts.get(finding.severity) ?? 0) + 1);
        return counts;
    }, [findings]);

    const visible = useMemo(
        () => (filter === 'all' ? findings : findings.filter((finding) => finding.severity === filter)),
        [filter, findings],
    );

    if (findings.length === 0) {
        return (
            <div className="empty">
                <span className="feature-icon" style={{ margin: '0 auto 10px' }}>
                    <IconCheckCircle size={22} />
                </span>
                <p style={{ fontWeight: 600, marginBottom: 4 }}>مفيش نتائج في الفحص ده</p>
                <p className="muted small">كل اللي اتقاس عدّى. ده مش ضمان أمان، ده نتيجة فحص سطحي في التاريخ ده.</p>
            </div>
        );
    }

    return (
        <div>
            <div className="row" style={{ gap: 6, marginBottom: 10 }} role="group" aria-label="فلتر الشدة">
                <button
                    type="button"
                    className="filter-chip"
                    aria-pressed={filter === 'all'}
                    onClick={() => setFilter('all')}
                >
                    الكل
                    <span className="count">{findings.length}</span>
                </button>
                {SEVERITY_ORDER.filter((severity) => (grouped.get(severity) ?? 0) > 0).map((severity) => (
                    <button
                        key={severity}
                        type="button"
                        className="filter-chip"
                        aria-pressed={filter === severity}
                        onClick={() => setFilter(severity)}
                    >
                        <span
                            className="severity-dot"
                            style={{ color: `var(--sev-${severity})` }}
                            aria-hidden
                        />
                        {SEVERITY_LABELS[severity]}
                        <span className="count">{grouped.get(severity)}</span>
                    </button>
                ))}
            </div>
            <div>
                {visible.map((finding, index) => (
                    <FindingRow key={`${finding.code}-${index}`} finding={finding} />
                ))}
            </div>
        </div>
    );
}
