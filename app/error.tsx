'use client';

import Link from 'next/link';
import { IconAlert } from '@/components/icons';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <main className="center-page">
            <div style={{ maxWidth: 440 }}>
                <span className="feature-icon" style={{ margin: '0 auto 14px' }}>
                    <IconAlert size={20} />
                </span>
                <h1 style={{ fontSize: '1.5rem' }}>حصلت مشكلة غير متوقعة</h1>
                <p className="muted small" style={{ marginTop: 6 }}>
                    جرّب تاني، ولو المشكلة كملت ارجع للرئيسية.
                    {error.digest ? (
                        <>
                            {' '}
                            <span className="num tiny">({error.digest})</span>
                        </>
                    ) : null}
                </p>
                <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
                    <button type="button" className="btn btn-primary" onClick={reset}>
                        جرّب تاني
                    </button>
                    <Link href="/" className="btn btn-ghost">
                        الرئيسية
                    </Link>
                </div>
            </div>
        </main>
    );
}
