import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLockup } from './Brand';
import { IconCheckCircle } from './icons';

/** تخطيط موحد لشاشات الحساب: الفورم في عمود، والهوية في عمود. */
export function AuthPageShell({
    children,
    quote,
    points,
    asideNote,
}: {
    children: ReactNode;
    quote: string;
    points?: string[];
    asideNote?: string;
}) {
    return (
        <main className="auth-page">
            <div className="auth-main">
                <div style={{ width: 'min(420px, 100%)', marginBottom: 24 }}>
                    <Link href="/" style={{ textDecoration: 'none' }}>
                        <BrandLockup size={32} />
                    </Link>
                </div>
                {children}
            </div>

            <aside className="auth-aside">
                <div>
                    <p className="quote">{quote}</p>
                    {points?.length ? (
                        <ul className="auth-points">
                            {points.map((point) => (
                                <li key={point}>
                                    <IconCheckCircle size={18} />
                                    {point}
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>
                <p className="tiny" style={{ color: '#8fb0aa', position: 'relative', zIndex: 1 }}>
                    {asideNote ?? 'حارس · YOUR WEBSITE. UNDER WATCH'}
                </p>
            </aside>
        </main>
    );
}
