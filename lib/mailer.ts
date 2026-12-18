/**
 * إرسال الإيميل: Resend لو فيه RESEND_API_KEY، وإلا بيطبع الرسالة في الكونسول (تطوير).
 * مفيش أي مفتاح في الكود، وكل الإعدادات من متغيرات البيئة.
 */

export interface Mail {
    to: string;
    subject: string;
    text: string;
}

export type MailResult = { delivered: boolean; provider: 'resend' | 'console' };

const FROM = process.env.HARIS_MAIL_FROM ?? 'حارس <onboarding@resend.dev>';

export async function sendMail(mail: Mail): Promise<MailResult> {
    const apiKey = process.env.RESEND_API_KEY;

    if (apiKey) {
        try {
            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
                body: JSON.stringify({ from: FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
                signal: AbortSignal.timeout(10_000),
            });
            if (response.ok) return { delivered: true, provider: 'resend' };
        } catch {
            // بنكمل للـconsole بدل ما نضيع الرسالة
        }
    }

    // في التطوير: الرسالة بتظهر في لوج السيرفر
    if (process.env.HARIS_MAIL_QUIET !== '1') {
        console.log(`\n[mail:console] to=${mail.to}\nsubject=${mail.subject}\n${mail.text}\n`);
    }
    return { delivered: false, provider: 'console' };
}

/** رابط التطبيق: من env في الإنتاج، أو من الطلب نفسه في التطوير. */
export function appUrl(request?: Request): string {
    if (process.env.HARIS_APP_URL) return process.env.HARIS_APP_URL.replace(/\/$/, '');
    if (request) return new URL(request.url).origin;
    return 'http://localhost:3000';
}

export function verificationMail(link: string): Pick<Mail, 'subject' | 'text'> {
    return {
        subject: 'أكّد إيميلك على حارس',
        text: `أهلاً بحضرتك،

اضغط الرابط ده عشان تأكد إيميلك على حارس (صالح ٢٤ ساعة):
${link}

لو مش إنت اللي عملت الحساب، تجاهل الرسالة دي.`,
    };
}

export function resetMail(link: string): Pick<Mail, 'subject' | 'text'> {
    return {
        subject: 'استعادة كلمة السر على حارس',
        text: `وصلنا طلب لإعادة تعيين كلمة السر.

الرابط صالح ٢٤ ساعة:
${link}

لو مش إنت اللي طلبت، تجاهل الرسالة وكلمة السر القديمة هتفضل شغالة.`,
    };
}

export function alertMail(hostname: string, message: string): Pick<Mail, 'subject' | 'text'> {
    const appUrl = (process.env.HARIS_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    return {
        subject: `تنبيه من حارس على ${hostname}`,
        text: `${message}

افتح لوحة التحكم عشان تشوف التفاصيل: ${appUrl}/dashboard

إنت مشترك في تنبيهات الفحص المجدول. تقدر توقفها من إعدادات الموقع في الداتابيز (notify_score_drop).`,
    };
}
