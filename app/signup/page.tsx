import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { BrandLockup } from '@/components/Brand';

export const metadata = { title: 'حساب جديد · حارس' };

export default function SignupPage() {
    return (
        <main style={{ minHeight: '100vh', padding: '32px 20px' }}>
            <div style={{ maxWidth: 420, margin: '0 auto 28px' }}>
                <Link href="/" style={{ textDecoration: 'none' }}>
                    <BrandLockup size={32} />
                </Link>
            </div>
            <AuthForm mode="signup" />
        </main>
    );
}
