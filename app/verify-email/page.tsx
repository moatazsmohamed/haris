import { AuthPageShell } from '@/components/AuthPageShell';
import { VerifyEmailPanel } from '@/components/VerifyEmailPanel';

export const metadata = { title: 'تأكيد الإيميل · حارس' };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
    const { token } = await searchParams;
    return (
        <AuthPageShell
            quote="«خطوة صغيرة، بس بتفرق: إيميل متحقق = حسابك محمي ومعروف.»"
            points={['التوكن بيشتغل مرة واحدة وبينتهي بعد ٢٤ ساعة.', 'لو الرابط ضاع، فيه إعادة إرسال من لوحة التحكم.']}
        >
            <VerifyEmailPanel token={token ?? ''} />
        </AuthPageShell>
    );
}
