import { AuthPageShell } from '@/components/AuthPageShell';
import { ResetPasswordForm } from '@/components/ResetPasswordForm';

export const metadata = { title: 'كلمة سر جديدة · حارس' };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
    const { token } = await searchParams;
    return (
        <AuthPageShell
            quote="«بعد ما تغيّر كلمة السر، كل الأجهزة القديمة بتخرج لوحدها.»"
            points={['الرابط بيشتغل مرة واحدة وبينتهي بعد ٢٤ ساعة.', 'كلمات السر بتتخزن scrypt hash بس.']}
        >
            <ResetPasswordForm token={token ?? ''} />
        </AuthPageShell>
    );
}
