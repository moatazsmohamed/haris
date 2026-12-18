'use client';

import { useState } from 'react';
import Link from 'next/link';
import { IconAlert, IconCheckCircle } from './icons';

export function ForgotPasswordForm() {
    const [email, setEmail] = useState('');
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const response = await fetch('/api/v1/auth/forgot-password', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
            if (!response.ok) throw new Error(data?.error?.message ?? 'حصلت مشكلة، جرب تاني.');
            setSent(true);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'حصلت مشكلة، جرب تاني.');
        } finally {
            setBusy(false);
        }
    };

    if (sent) {
        return (
            <div className="card auth-card" style={{ padding: '1.75rem' }}>
                <div className="row" style={{ gap: 10, color: 'var(--teal-ink)' }}>
                    <IconCheckCircle size={22} />
                    <h1 style={{ fontSize: '1.4rem', color: 'inherit' }}>شوف إيميلك</h1>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                    لو الإيميل ده متسجل عندنا، رابط استعادة كلمة السر اتبعت. الرابط صالح ٢٤ ساعة.
                </p>
                <Link href="/login" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                    رجوع للدخول
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="card auth-card" style={{ padding: '1.75rem' }}>
            <h1 style={{ fontSize: '1.4rem', marginBottom: 6 }}>نسيت كلمة السر؟</h1>
            <p className="muted small" style={{ marginBottom: 18 }}>
                اكتب إيميلك، وهنبعتلك رابط تعيّن بيه كلمة سر جديدة.
            </p>

            <div className="field" style={{ marginBottom: 12 }}>
                <label className="label" htmlFor="email">
                    الإيميل
                </label>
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

            {error ? (
                <p className="form-error" role="alert">
                    <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
                    <span>{error}</span>
                </p>
            ) : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? (
                    <>
                        <span className="spin" aria-hidden />
                        بنبعت…
                    </>
                ) : (
                    'ابعت رابط الاستعادة'
                )}
            </button>
            <p className="muted small" style={{ marginTop: 16, textAlign: 'center' }}>
                افتكرتها؟ <Link href="/login">ادخل</Link>
            </p>
        </form>
    );
}
