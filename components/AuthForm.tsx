'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

/**
 * شاشة دخول/تسجيل واحدة، بتتكلم مع /api/v1/auth مباشرة.
 * كل الأخطاء بتظهر بالعربي اللي راجع من الـAPI نفسه.
 */

type Mode = 'login' | 'signup';

export function AuthForm({ mode }: { mode: Mode }) {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const isSignup = mode === 'signup';

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            const response = await fetch(`/api/v1/auth/${mode}`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (isSignup && response.status === 201) {
                const login = await fetch('/api/v1/auth/login', {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ email, password }),
                });
                if (!login.ok) throw new Error('اتعمل الحساب بس الدخول محتاج محاولة تانية.');
            } else if (!response.ok) {
                const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
                throw new Error(body?.error?.message ?? 'حصلت مشكلة، جرب تاني.');
            }

            router.push('/dashboard');
            router.refresh();
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'حصلت مشكلة، جرب تاني.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} className="card" style={{ padding: 28, maxWidth: 420, margin: '0 auto' }}>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>{isSignup ? 'اعمل حساب' : 'ادخل على حسابك'}</h1>
            <p className="muted" style={{ marginBottom: 22 }}>
                {isSignup ? 'إيميل وكلمة سر، وبعدها تضيف موقعك وتثبت ملكيته.' : 'إيميلك وكلمة السر اللي سجلت بيهم.'}
            </p>

            <div className="field">
                <label className="label" htmlFor="email">الإيميل</label>
                <input
                    id="email"
                    className="input"
                    dir="ltr"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                />
            </div>

            <div className="field">
                <label className="label" htmlFor="password">كلمة السر</label>
                <input
                    id="password"
                    className="input"
                    dir="ltr"
                    type="password"
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    minLength={8}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />
                {isSignup && <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>٨ حروف على الأقل.</p>}
            </div>

            {error && (
                <p role="alert" style={{ color: 'var(--sev-critical)', fontSize: 14, marginBottom: 12 }}>
                    {error}
                </p>
            )}

            <button type="submit" className="btn btn-primary" disabled={busy} style={{ width: '100%' }}>
                {busy ? 'لحظة…' : isSignup ? 'اعمل الحساب' : 'ادخل'}
            </button>

            <p className="muted" style={{ fontSize: 14, marginTop: 16, textAlign: 'center' }}>
                {isSignup ? (
                    <>عندك حساب؟ <Link href="/login">ادخل</Link></>
                ) : (
                    <>لسه معندكش حساب؟ <Link href="/signup">اعمل واحد</Link></>
                )}
            </p>
        </form>
    );
}
