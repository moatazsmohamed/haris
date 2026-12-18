import type { CategoryScore } from '@/lib/scanner/types';
import { CATEGORY_LABELS } from '@/lib/scanner/types';

export function CategoryBars({ categories }: { categories: CategoryScore[] }) {
    if (categories.length === 0) {
        return <p className="small muted">مفيش فئات مقاسة في الفحص ده.</p>;
    }

    return (
        <div className="stack" style={{ gap: '0.9rem' }}>
            {categories.map((category) => {
                const percent = category.max === 0 ? 0 : Math.round((category.awarded / category.max) * 100);
                const tone =
                    percent >= 90 ? 'var(--grade-a)' : percent >= 60 ? 'var(--grade-c)' : 'var(--grade-f)';
                const textTone = percent >= 90 ? '#15803d' : percent >= 60 ? '#9a6b1e' : '#b91c1c';
                return (
                    <div key={category.category}>
                        <div className="row-between" style={{ marginBottom: 6 }}>
                            <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>
                                {CATEGORY_LABELS[category.category]}
                            </span>
                            <span className="row" style={{ gap: 8 }}>
                                <span className="num tiny muted">
                                    {category.status === 'error' ? 'فشل القياس' : `${category.awarded} / ${category.max}`}
                                </span>
                                {category.status === 'error' ? (
                                    <span className="badge badge-medium">خطأ</span>
                                ) : (
                                    <span className="num tiny" style={{ color: textTone, fontWeight: 600 }}>
                                        {percent}%
                                    </span>
                                )}
                            </span>
                        </div>
                        <div className="bar" aria-hidden>
                            <span
                                style={{
                                    width: `${category.status === 'error' ? 0 : percent}%`,
                                    background: category.status === 'error' ? 'var(--hairline-strong)' : tone,
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
