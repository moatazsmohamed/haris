'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandTile } from './Brand';
import { IconGrid, IconKey, IconLogout, IconPlus, IconSettings } from './icons';

const NAV = [
    { href: '/dashboard', label: 'لوحة التحكم', icon: IconGrid },
    { href: '/sites/new', label: 'إضافة موقع', icon: IconPlus },
    { href: '/billing', label: 'الباقات', icon: IconKey },
    { href: '/settings', label: 'الإعدادات', icon: IconSettings },
];

function LogoutButton() {
    const [busy, setBusy] = useState(false);
    return (
        <button
            type="button"
            className="sidebar-logout"
            disabled={busy}
            onClick={async () => {
                setBusy(true);
                try {
                    await fetch('/api/v1/auth/logout', { method: 'POST' });
                } finally {
                    window.location.href = '/login';
                }
            }}
        >
            <IconLogout size={15} />
            {busy ? 'بيخرج…' : 'خروج'}
        </button>
    );
}

export function Shell({
    title,
    subtitle,
    action,
    user,
    children,
}: {
    title: React.ReactNode;
    subtitle?: string;
    action?: React.ReactNode;
    user?: { email: string };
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
                    {user ? (
                        <div className="sidebar-user">
                            <span className="sidebar-user-email" title={user.email}>
                                {user.email}
                            </span>
                            <LogoutButton />
                        </div>
                    ) : null}
                    <p style={{ margin: 0 }}>نسخة تطوير</p>
                    <p style={{ margin: '4px 0 0' }}>مفيش فحص لموقع غير متحقق.</p>
                </div>
            </aside>

            <main className="main" id="main">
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
            </main>
        </div>
    );
}
