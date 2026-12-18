import type { CategoryScore } from '@/lib/scanner/types';
import { CATEGORY_LABELS } from '@/lib/scanner/types';

export function CategoryBars({ categories }: { categories: CategoryScore[] }) {
    return (
        <div className="stack">
            {categories.map((category) => {
                const percent = category.max === 0 ? 0 : Math.round((category.awarded / category.max) * 100);
                const tone =
                    percent >= 90 ? 'var(--grade-a)' : percent >= 60 ? 'var(--grade-c)' : 'var(--grade-f)';
                return (
                    <div key={category.category}>
                        <div className="row-between" style={{ marginBottom: 6 }}>
                            <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>
                                {CATEGORY_LABELS[category.category]}
                            </span>
                            <span className="num tiny muted">
                                {category.status === 'error' ? 'فشل القياس' : `${category.awarded} / ${category.max}`}
                            </span>
                        </div>
                        <div className="bar">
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
