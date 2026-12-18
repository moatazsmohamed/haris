import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';

export default function NotFound() {
    return (
        <main className="center-page">
            <div style={{ maxWidth: 440 }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
                    <BrandLockup size={30} />
                </div>
                <div className="big-code">404</div>
                <h1 style={{ fontSize: '1.5rem', marginTop: 8 }}>الصفحة دي مش موجودة</h1>
                <p className="muted small" style={{ marginTop: 6 }}>
                    يمكن الرابط قديم، أو الموقع اللي بتدور عليه اتشال.
                </p>
                <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
                    <Link href="/" className="btn btn-primary">
                        الرئيسية
                    </Link>
                    <Link href="/dashboard" className="btn btn-ghost">
                        لوحة التحكم
                    </Link>
                </div>
            </div>
        </main>
    );
}
