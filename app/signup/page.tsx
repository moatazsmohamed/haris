import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';
import { AuthForm } from '@/components/AuthForm';
import { IconCheckCircle } from '@/components/icons';

export const metadata = { title: 'حساب جديد · حارس' };

export default function SignupPage() {
    return (
        <main className="auth-page">
            <div className="auth-main">
                <div style={{ width: 'min(420px, 100%)', marginBottom: 24 }}>
                    <Link href="/" style={{ textDecoration: 'none' }}>
                        <BrandLockup size={32} />
                    </Link>
                </div>
                <AuthForm mode="signup" />
            </div>

            <aside className="auth-aside">
                <div>
                    <p className="quote">«اعرف موقعك آمن ولا لأ، بالعربي، وبخطوات تتنفذ.»</p>
                    <ul className="auth-points">
                        <li>
                            <IconCheckCircle size={18} />
                            فحص من بره بس: مفيش اختراق، مفيش تخمين، ومفيش تخزين لمحتوى صفحاتك.
                        </li>
                        <li>
                            <IconCheckCircle size={18} />
                            خمس فئات، ١٠٠ نقطة، وتقييم حرف واحد واضح.
                        </li>
                        <li>
                            <IconCheckCircle size={18} />
                            بيانات تجريبية في النسخة دي، والحساب بيشتغل على المخزن المؤقت.
                        </li>
                    </ul>
                </div>
                <p className="tiny" style={{ color: '#8fb0aa', position: 'relative', zIndex: 1 }}>
                    حارس · YOUR WEBSITE. UNDER WATCH
                </p>
            </aside>
        </main>
    );
}
