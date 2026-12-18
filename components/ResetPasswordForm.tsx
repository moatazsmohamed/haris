'use client';

import { useState } from 'react';
import Link from 'next/link';
import { IconAlert, IconCheckCircle, IconEye, IconEyeOff } from './icons';

export function ResetPasswordForm({ token }: { token: string }) {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!token) {
        return (
            <div className="card auth-card" style={{ padding: '1.75rem' }}>
                <div className="row" style={{ gap: 10 }}>
                    <IconAlert size={20} />
                    <h1 style={{ fontSize: '1.4rem' }}>الرابط ناقص</h1>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                    الرابط لازم يكون فيه توكن. اطلب رابط استعادة جديد.
                </p>
                <Link href="/forgot-password" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                    اطلب رابط جديد
                </Link>
            </div>
        );
    }

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (password !== confirm) {
            setError('كلمتين السر مش متطابقين.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const response = await fetch('/api/v1/auth/reset-password', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ token, password }),
            });
            const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
            if (!response.ok) throw new Error(data?.error?.message ?? 'حصلت مشكلة، جرب تاني.');
            setDone(true);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'حصلت مشكلة، جرب تاني.');
        } finally {
            setBusy(false);
        }
    };

    if (done) {
        return (
            <div className="card auth-card" style={{ padding: '1.75rem' }}>
                <div className="row" style={{ gap: 10, color: 'var(--teal-ink)' }}>
                    <IconCheckCircle size={22} />
                    <h1 style={{ fontSize: '1.4rem', color: 'inherit' }}>كلمة السر اتغيرت</h1>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                    كل الجلسات القديمة اتقفلت. ادخل بكلمة السر الجديدة.
                </p>
                <Link href="/login" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                    ادخل
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="card auth-card" style={{ padding: '1.75rem' }}>
            <h1 style={{ fontSize: '1.4rem', marginBottom: 6 }}>كلمة سر جديدة</h1>
            <p className="muted small" style={{ marginBottom: 18 }}>
                اختار كلمة سر قوية، ٨ حروف على الأقل.
            </p>

            <div className="field" style={{ marginBottom: 12 }}>
                <label className="label" htmlFor="password">
                    كلمة السر الجديدة
                </label>
                <div className="input-wrap">
                    <input
                        id="password"
                        className="input"
                        dir="ltr"
                        type={show ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={8}
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                        type="button"
                        className="input-affix"
                        onClick={() => setShow((value) => !value)}
                        aria-label={show ? 'اخفي كلمة السر' : 'اظهر كلمة السر'}
                        tabIndex={-1}
                    >
                        {show ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </button>
                </div>
            </div>

            <div className="field" style={{ marginBottom: 12 }}>
                <label className="label" htmlFor="confirm">
                    تأكيد كلمة السر
                </label>
                <input
                    id="confirm"
                    className="input"
                    dir="ltr"
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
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
                        بنحفظ…
                    </>
                ) : (
                    'احفظ كلمة السر'
                )}
            </button>
        </form>
    );
}
