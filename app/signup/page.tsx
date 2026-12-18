import { AuthForm } from '@/components/AuthForm';
import { AuthPageShell } from '@/components/AuthPageShell';

export const metadata = { title: 'حساب جديد · حارس' };

export default function SignupPage() {
    return (
        <AuthPageShell
            quote="«اعرف موقعك آمن ولا لأ، بالعربي، وبخطوات تتنفذ.»"
            points={[
                'فحص من بره بس: مفيش اختراق، مفيش تخمين، ومفيش تخزين لمحتوى صفحاتك.',
                'خمس فئات، ١٠٠ نقطة، وتقييم حرف واحد واضح.',
                'إثبات ملكية إجباري قبل أي فحص.',
            ]}
        >
            <AuthForm mode="signup" />
        </AuthPageShell>
    );
}
