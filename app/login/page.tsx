import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';
import { AuthForm } from '@/components/AuthForm';
import { IconCheckCircle } from '@/components/icons';

export const metadata = { title: 'دخول · حارس' };

export default function LoginPage() {
    return (
        <main className="auth-page">
            <div className="auth-main">
                <div style={{ width: 'min(420px, 100%)', marginBottom: 24 }}>
                    <Link href="/" style={{ textDecoration: 'none' }}>
                        <BrandLockup size={32} />
                    </Link>
                </div>
                <AuthForm mode="login" />
            </div>

            <aside className="auth-aside">
                <div>
                    <p className="quote">«حارس مش بيبيع الخوف من الاختراق؛ بيبيع الطمنان والوضوح والسيطرة.»</p>
                    <ul className="auth-points">
                        <li>
                            <IconCheckCircle size={18} />
                            تقرير عربي مفهوم، مش مقالة إنجليزي بمئات السطور.
                        </li>
                        <li>
                            <IconCheckCircle size={18} />
                            خطوات إصلاح عملية تتنفذ، والدليل اللي اتقاس جنب كل نقطة.
                        </li>
                        <li>
                            <IconCheckCircle size={18} />
                            مفيش فحص لموقع قبل إثبات ملكية صاحبه.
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
