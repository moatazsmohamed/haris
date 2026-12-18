'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandTile } from './Brand';
import { IconGrid, IconPlus, IconShield } from './icons';

const NAV = [
    { href: '/dashboard', label: 'لوحة التحكم', icon: IconGrid },
    { href: '/sites/new', label: 'إضافة موقع', icon: IconPlus },
    { href: '/scans/icpc-hub', label: 'تقرير تجريبي', icon: IconShield },
];

export function Shell({
    title,
    subtitle,
    action,
    children,
}: {
    title: React.ReactNode;
    subtitle?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    const pathname = usePathname();

    return (
        <div className="shell">
            <a href="#main" className="skip-link">
                تخطَّ إلى المحتوى
            </a>
            <aside className="sidebar">
                <Link href="/dashboard" className="sidebar-brand" style={{ textDecoration: 'none' }}>
                    <BrandTile size={28} />
                    <span>حارس</span>
                </Link>

                <nav aria-label="التنقل">
                    <p className="nav-group-label">المساحة</p>
                    {NAV.map((item) => {
                        const Icon = item.icon;
                        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="nav-link"
                                aria-current={active ? 'page' : undefined}
                            >
                                <Icon size={18} />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="sidebar-foot">
                    <p style={{ margin: 0 }}>نسخة تطوير · بيانات تجريبية</p>
                    <p style={{ margin: '4px 0 0' }}>مفيش فحص لموقع غير متحقق.</p>
                </div>
            </aside>

            <div className="main" id="main">
                <div className="topbar">
                    <div style={{ minWidth: 0 }}>
                        <h1 className="page-title">{title}</h1>
                        {subtitle ? (
                            <p className="muted small" style={{ marginTop: 2 }}>
                                {subtitle}
                            </p>
                        ) : null}
                    </div>
                    {action ? <div className="no-print">{action}</div> : null}
                </div>
                {children}
            </div>
        </div>
    );
}
