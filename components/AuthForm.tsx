'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { IconAlert, IconEye, IconEyeOff } from './icons';

/**
 * شاشة دخول/تسجيل واحدة، بتتكلم مع /api/v1/auth مباشرة.
 * كل الأخطاء بتظهر بالعربي اللي راجع من الـAPI نفسه.
 */

type Mode = 'login' | 'signup';

export function AuthForm({ mode }: { mode: Mode }) {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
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
        <form onSubmit={submit} className="card auth-card" style={{ padding: '1.75rem' }}>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 6 }}>{isSignup ? 'اعمل حساب' : 'ادخل على حسابك'}</h1>
            <p className="muted small" style={{ marginBottom: 20 }}>
                {isSignup
                    ? 'إيميل وكلمة سر، وبعدها تضيف موقعك وتثبت ملكيته.'
                    : 'إيميلك وكلمة السر اللي سجلت بيهم.'}
            </p>

            <div className="field" style={{ marginBottom: 14 }}>
                <label className="label" htmlFor="email">
                    الإيميل
                </label>
                <input
                    id="email"
                    className="input"
                    dir="ltr"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    disabled={busy}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                />
            </div>

            <div className="field" style={{ marginBottom: 8 }}>
                <div className="row-between" style={{ marginBottom: 0 }}>
                    <label className="label" htmlFor="password" style={{ marginBottom: 0 }}>
                        كلمة السر
                    </label>
                    {!isSignup && (
                        <Link href="/forgot-password" className="tiny">
                            نسيتها؟
                        </Link>
                    )}
                </div>
                <div className="input-wrap">
                    <input
                        id="password"
                        className="input"
                        dir="ltr"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={isSignup ? 'new-password' : 'current-password'}
                        minLength={8}
                        required
                        disabled={busy}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                        type="button"
                        className="input-affix"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? 'اخفي كلمة السر' : 'اظهر كلمة السر'}
                        aria-pressed={showPassword}
                        tabIndex={-1}
                    >
                        {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </button>
                </div>
                {isSignup && (
                    <p className="hint">٨ حروف على الأقل.</p>
                )}
            </div>

            <div aria-live="polite" style={{ minHeight: 0 }}>
                {error && (
                    <p className="form-error" role="alert">
                        <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
                        <span>{error}</span>
                    </p>
                )}
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={busy} style={{ marginTop: 8 }}>
                {busy ? (
                    <>
                        <span className="spin" aria-hidden />
                        لحظة…
                    </>
                ) : isSignup ? (
                    'اعمل الحساب'
                ) : (
                    'ادخل'
                )}
            </button>

            <p className="muted small" style={{ marginTop: 16, textAlign: 'center' }}>
                {isSignup ? (
                    <>
                        عندك حساب؟ <Link href="/login">ادخل</Link>
                    </>
                ) : (
                    <>
                        لسه معندكش حساب؟ <Link href="/signup">اعمل واحد</Link>
                    </>
                )}
            </p>
        </form>
    );
}
