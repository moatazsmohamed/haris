import type { Grade } from '@/lib/scanner/types';
import { GRADE_LABELS } from '@/lib/scanner/score';

const TONE: Record<Grade, string> = {
    A: 'var(--grade-a)',
    B: 'var(--grade-b)',
    C: 'var(--grade-c)',
    D: 'var(--grade-d)',
    F: 'var(--grade-f)',
};

export function ScoreRing({
    score,
    grade,
    size = 132,
    caption,
}: {
    score: number | null;
    grade: Grade | null;
    size?: number;
    caption?: string;
}) {
    const stroke = Math.max(8, Math.round(size * 0.075));
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const value = score ?? 0;
    const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
    const tone = grade ? TONE[grade] : 'var(--hairline-strong)';

    return (
        <div
            className="ring"
            style={{ width: size, height: size, ['--tone' as string]: tone }}
            role="img"
            aria-label={score === null ? 'مفيش درجة' : `الدرجة ${score} من 100${grade ? `، التقييم ${grade}` : ''}`}
        >
            <svg width={size} height={size} aria-hidden>
                <circle
                    className="ring-track"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={stroke}
                />
                <circle
                    className="ring-value"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={stroke}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                />
            </svg>
            <div className="ring-center">
                <span className="ring-score num" style={{ fontSize: size * 0.3 }}>
                    {score === null ? '—' : score}
                </span>
                <span className="ring-grade" style={{ color: tone }}>
                    {grade ? `${grade} · ${GRADE_LABELS[grade]}` : 'مفيش تقييم'}
                </span>
                {caption ? <span className="ring-grade">{caption}</span> : null}
            </div>
        </div>
    );
}
