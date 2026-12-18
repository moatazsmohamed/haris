import { AuthForm } from '@/components/AuthForm';
import { AuthPageShell } from '@/components/AuthPageShell';

export const metadata = { title: 'دخول · حارس' };

export default function LoginPage() {
    return (
        <AuthPageShell
            quote="«حارس مش بيبيع الخوف من الاختراق؛ بيبيع الطمنان والوضوح والسيطرة.»"
            points={[
                'تقرير عربي مفهوم، مش مقالة إنجليزي بمئات السطور.',
                'خطوات إصلاح عملية تتنفذ، والدليل اللي اتقاس جنب كل نقطة.',
                'مفيش فحص لموقع قبل إثبات ملكية صاحبه.',
            ]}
        >
            <AuthForm mode="login" />
        </AuthPageShell>
    );
}
