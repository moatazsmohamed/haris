'use client';

import { useState } from 'react';
import { IconAlert, IconCheckCircle, IconMail } from './icons';

export function VerifyEmailBanner() {
    const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle');

    const resend = async () => {
        setState('busy');
        const response = await fetch('/api/v1/auth/verify-email/resend', { method: 'POST' });
        setState(response.ok ? 'sent' : 'error');
    };

    if (state === 'sent') {
        return (
            <p className="callout" style={{ marginBottom: '1rem', display: 'flex', gap: 10, alignItems: 'center' }}>
                <IconCheckCircle size={18} style={{ flex: 'none' }} />
                <span>بعتنالك رابط تحقق جديد. افتح إيميلك ودوس عليه.</span>
            </p>
        );
    }

    return (
        <div
            className="callout callout-warn"
            style={{ marginBottom: '1rem', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}
        >
            <IconAlert size={18} style={{ flex: 'none' }} />
            <span style={{ flex: 1, minWidth: 200 }}>
                إيميلك لسه مش متحقق. التحقق بيحمي حسابك وبيفعّل استعادة كلمة السر.
                {state === 'error' ? ' الإرسال فشل، جرب تاني.' : ''}
            </span>
            <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resend}
                disabled={state === 'busy'}
            >
                {state === 'busy' ? (
                    <>
                        <span className="spin" aria-hidden />
                        بنبعت…
                    </>
                ) : (
                    <>
                        <IconMail size={15} />
                        ابعت رابط التحقق
                    </>
                )}
            </button>
        </div>
    );
}
