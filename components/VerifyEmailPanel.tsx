'use client';

import { useState } from 'react';
import Link from 'next/link';
import { IconAlert, IconCheckCircle, IconMail } from './icons';

type State = 'idle' | 'busy' | 'done' | 'error';

export function VerifyEmailPanel({ token }: { token: string }) {
    const [state, setState] = useState<State>('idle');
    const [message, setMessage] = useState<string | null>(null);

    if (!token) {
        return (
            <div className="card auth-card" style={{ padding: '1.75rem' }}>
                <div className="row" style={{ gap: 10 }}>
                    <IconAlert size={20} />
                    <h1 style={{ fontSize: '1.4rem' }}>الرابط ناقص</h1>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                    الرابط لازم يكون فيه توكن التحقق. افتح الرسالة اللي وصلتك، أو اطلب واحدة جديدة من
                    لوحة التحكم.
                </p>
                <Link href="/dashboard" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                    لوحة التحكم
                </Link>
            </div>
        );
    }

    const confirm = async () => {
        setState('busy');
        setMessage(null);
        const response = await fetch('/api/v1/auth/verify-email', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ token }),
        });
        const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        if (response.ok) {
            setState('done');
            return;
        }
        setState('error');
        setMessage(data?.error?.message ?? 'حصلت مشكلة، جرب تاني.');
    };

    if (state === 'done') {
        return (
            <div className="card auth-card" style={{ padding: '1.75rem' }}>
                <div className="row" style={{ gap: 10, color: 'var(--teal-ink)' }}>
                    <IconCheckCircle size={22} />
                    <h1 style={{ fontSize: '1.4rem', color: 'inherit' }}>الإيميل اتأكد</h1>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                    تمام، إيميلك بقى موثّق على حسابك.
                </p>
                <Link href="/dashboard" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                    كمّل للوحة التحكم
                </Link>
            </div>
        );
    }

    return (
        <div className="card auth-card" style={{ padding: '1.75rem' }}>
            <div className="row" style={{ gap: 10 }}>
                <IconMail size={20} />
                <h1 style={{ fontSize: '1.4rem' }}>أكّد إيميلك</h1>
            </div>
            <p className="muted small" style={{ marginTop: 8, marginBottom: 16 }}>
                دوس الزر عشان نأكد إن الإيميل بتاعك. الرابط صالح ٢٤ ساعة وبيشتغل مرة واحدة.
            </p>

            {message ? (
                <p className="form-error" role="alert" aria-live="polite">
                    <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
                    <span>{message}</span>
                </p>
            ) : null}

            <button type="button" className="btn btn-primary btn-block" onClick={confirm} disabled={state === 'busy'}>
                {state === 'busy' ? (
                    <>
                        <span className="spin" aria-hidden />
                        بنأكد…
                    </>
                ) : (
                    'أكد الإيميل'
                )}
            </button>
            <p className="tiny muted" style={{ marginTop: 12, textAlign: 'center' }}>
                الرابط بايظ؟ <Link href="/dashboard">اطلب واحد جديد من لوحة التحكم</Link>
            </p>
        </div>
    );
}
