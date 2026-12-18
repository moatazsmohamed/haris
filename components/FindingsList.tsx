'use client';

import { useMemo, useState } from 'react';
import { RULES_BY_CODE } from '@/lib/scanner/rules';
import { SEVERITY_LABELS, SEVERITY_ORDER, type Finding, type Severity } from '@/lib/scanner/types';
import { SeverityBadge } from './SeverityBadge';
import { IconCopy } from './icons';

function FindingRow({ finding }: { finding: Finding }) {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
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
                onClick={() => setOpen((value) => !value)}
            >
                <span style={{ flex: 1 }}>
                    <span className="finding-title">{finding.title}</span>
                    <span className="row" style={{ gap: 8, marginTop: 4 }}>
                        <SeverityBadge severity={finding.severity} />
                        <span className="finding-code">{finding.code}</span>
                    </span>
                </span>
                <span className="muted tiny" aria-hidden>
                    {open ? 'إخفاء' : 'التفاصيل'}
                </span>
            </button>

            {open ? (
                <div className="finding-body">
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
                    <button type="button" className="btn btn-quiet" onClick={copyEvidence} style={{ marginTop: 8 }}>
                        <IconCopy size={16} />
                        {copied ? 'اتنسخ' : 'انسخ الدليل'}
                    </button>
                </div>
            ) : null}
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
                <p style={{ fontWeight: 600, marginBottom: 4 }}>مفيش نتائج في الفحص ده</p>
                <p className="muted small">كل اللي اتقاس عدّى. ده مش ضمان أمان، ده نتيجة فحص سطحي في التاريخ ده.</p>
            </div>
        );
    }

    return (
        <div>
            <div className="row" style={{ gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                <button
                    type="button"
                    className={`badge ${filter === 'all' ? 'badge-forest' : 'badge-neutral'}`}
                    style={{ border: 0, cursor: 'pointer' }}
                    onClick={() => setFilter('all')}
                >
                    الكل ({findings.length})
                </button>
                {SEVERITY_ORDER.filter((severity) => (grouped.get(severity) ?? 0) > 0).map((severity) => (
                    <button
                        key={severity}
                        type="button"
                        className={`badge ${filter === severity ? 'badge-forest' : `badge-${severity}`}`}
                        style={{ border: 0, cursor: 'pointer' }}
                        onClick={() => setFilter(severity)}
                    >
                        {SEVERITY_LABELS[severity]} ({grouped.get(severity)})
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
