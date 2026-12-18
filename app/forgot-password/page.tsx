import { AuthPageShell } from '@/components/AuthPageShell';
import { ForgotPasswordForm } from '@/components/ForgotPasswordForm';

export const metadata = { title: 'استعادة كلمة السر · حارس' };

export default function ForgotPasswordPage() {
    return (
        <AuthPageShell
            quote="«كلمة السر بتاعتك مش بتتخزن عندنا أصلًا — بنحفظ hash بس.»"
            points={['لو الإيميل مش متسجل، الرد بيبقى نفسه عشان محدش يعرف مين عنده حساب.', 'كل الجلسات بتتقفل بعد تغيير كلمة السر.']}
        >
            <ForgotPasswordForm />
        </AuthPageShell>
    );
}
