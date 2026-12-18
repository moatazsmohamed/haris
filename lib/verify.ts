/**
 * إثبات الملكية: ملف على المسار الثابت /.well-known/haris-verify.txt
 * لازم يحتوي التوكن بالظبط. أي فشل شبكة = فشل تحقق، مش تحقق ناجح.
 */

export type VerifyResult = { ok: true } | { ok: false; message: string };

const TIMEOUT_MS = 8000;

export async function verifyOwnership(hostname: string, token: string): Promise<VerifyResult> {
    const url = `https://${hostname}/.well-known/haris-verify.txt`;
    try {
        const response = await fetch(url, {
            redirect: 'follow',
            signal: AbortSignal.timeout(TIMEOUT_MS),
            headers: { 'user-agent': 'HarisOwnershipVerifier/1.0' },
        });
        if (!response.ok) {
            return { ok: false, message: `ملف التحقق رجّع ${response.status}. حط الملف على ${url} وجرب تاني.` };
        }
        const body = (await response.text()).trim();
        if (body !== token) {
            return { ok: false, message: 'الملف موجود بس المحتوى مش مطابق للتوكن.' };
        }
        return { ok: true };
    } catch {
        return { ok: false, message: `مقدرناش نوصل لـ${url}. اتأكد إن الملف مرفوع والموقع شغال.` };
    }
}
