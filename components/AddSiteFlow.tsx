'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { checkHost } from '@/lib/validate';
import type { PublicSite } from '@/lib/dto';
import { getVerificationInstruction, verificationStage, verificationFailure, type VerificationMethod } from '@/lib/onboarding';
import {
    IconAlert,
    IconCheck,
    IconCheckCircle,
    IconChevron,
    IconCopy,
    IconFileText,
    IconGlobe,
    IconKey,
} from './icons';
import { Shell } from './Shell';

type Method = VerificationMethod;
type Stage = 'url' | 'verify' | 'done';
type SiteSummary = Pick<PublicSite, 'id' | 'hostname' | 'status'>;

type ApiResponse<T> = { ok: boolean; status: number; data: T | null };

async function call<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
    try {
        const response = await fetch(path, {
            ...init,
            cache: 'no-store',
            headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
        });
        const data = (await response.json().catch(() => null)) as T | null;
        return { ok: response.ok, status: response.status, data };
    } catch {
        // Network failure is not proof that a server-side change did not happen.
        return { ok: false, status: 0, data: null };
    }
}

function errorText(data: unknown): string | null {
    if (data && typeof data === 'object' && 'error' in data) {
        const error = (data as { error?: { message?: string } }).error;
        if (error?.message) return error.message;
    }
    return null;
}

const METHODS: { id: Method; label: string; icon: typeof IconGlobe }[] = [
    { id: 'dns_txt', label: 'سجل TXT', icon: IconGlobe },
    { id: 'html_file', label: 'ملف نصي', icon: IconFileText },
    { id: 'meta_tag', label: 'وسم meta', icon: IconKey },
];

function CopyField({ value }: { value: string }) {
    const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
    return (
        <div className="stack" style={{ gap: 6 }}>
            <pre className="code" dir="ltr" style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{value}</pre>
            <button
                type="button"
                className="btn btn-quiet btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(value);
                        setCopyStatus('copied');
                    } catch {
                        setCopyStatus('failed');
                    }
                }}
            >
                {copyStatus === 'copied' ? <IconCheck size={16} /> : <IconCopy size={16} />}
                انسخ القيمة
            </button>
            <span className="tiny muted" role="status" aria-live="polite">
                {copyStatus === 'copied' ? 'اتنسخت القيمة.' : copyStatus === 'failed' ? 'النسخ التلقائي متاحش؛ ظلّل القيمة وانسخها يدويًا.' : ''}
            </span>
        </div>
    );
}

function Stepper({ stage }: { stage: Stage }) {
    const step = stage === 'url' ? 1 : stage === 'verify' ? 2 : 3;
    const items = ['اكتب الرابط', 'أثبت الملكية', 'ابدأ الفحص'];

    return (
        <div className="stepper" aria-label="خطوات إضافة الموقع">
            {items.map((label, index) => {
                const number = index + 1;
                const state = number < step ? 'done' : number === step ? 'current' : 'upcoming';
                return (
                    <span key={label} style={{ display: 'contents' }}>
                        <span className="stepper-item" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
                            <span className="dot">{state === 'done' ? <IconCheck size={12} /> : number}</span>
                            {label}
                        </span>
                        {index < items.length - 1 ? (
                            <IconChevron
                                size={14}
                                className="stepper-sep"
                                style={{ transform: 'rotate(90deg)' }}
                            />
                        ) : null}
                    </span>
                );
            })}
        </div>
    );
}

export function AddSiteFlow({
    user, initialSite = null, initialError = null, initialExpired = false,
}: {
    user: { email: string };
    initialSite?: SiteSummary | null;
    initialError?: string | null;
    initialExpired?: boolean;
}) {
    const router = useRouter();
    const [stage, setStage] = useState<Stage>(verificationStage(initialSite?.status));
    const [input, setInput] = useState(initialSite?.hostname ?? '');
    const [site, setSite] = useState<SiteSummary | null>(initialSite);
    const [token, setToken] = useState<string | null>(null);
    const [method, setMethod] = useState<Method>('dns_txt');
    const [expired, setExpired] = useState(initialExpired);
    const [rotationPrompt, setRotationPrompt] = useState(false);
    const [busy, setBusy] = useState<null | 'create' | 'verify' | 'rotate' | 'scan'>(null);
    const [error, setError] = useState<string | null>(initialError);
    const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

    const host = site?.hostname ?? '';
    const api = async <T,>(path: string, init?: RequestInit): Promise<ApiResponse<T>> => {
        const result = await call<T>(path, init);
        if (result.status === 401) router.push('/login');
        return result;
    };

    // A pending site can be resumed with the proof already published by its owner.
    // Never regenerate the one-time token on page load or duplicate registration.
    const applySiteSummary = (nextSite: SiteSummary, newToken: string | null = null) => {
        setSite(nextSite);
        setInput(nextSite.hostname);
        setToken(newToken);
        setExpired(false);
        setRotationPrompt(false);
        setVerifyMessage(null);
        setError(null);
        setStage(verificationStage(nextSite.status));
    };

    const submitUrl = async (event: React.FormEvent) => {
        event.preventDefault();
        if (busy !== null) return;
        const check = checkHost(input);
        if (!check.ok) {
            setError(check.message);
            return;
        }

        setError(null);
        setBusy('create');
        try {
            const response = await api<{ site: PublicSite; verification: { token: string } }>('/api/v1/sites', {
                method: 'POST',
                body: JSON.stringify({ hostname: check.host }),
            });
            if (response.status === 409) {
                const list = await api<{ sites: PublicSite[] }>('/api/v1/sites');
                const existing = list.data?.sites.find((item) => item.hostname === check.host);
                if (existing) {
                    applySiteSummary(existing);
                    return;
                }
                setError('الموقع ده مضاف عندك قبل كده. افتحه من لوحة التحكم وكمل التحقق.');
                return;
            }
            if (!response.ok || !response.data) {
                setError(response.status === 0
                    ? 'الاتصال انقطع. حاول تاني؛ لو الموقع اتسجل هنكمّل من نفس الموقع.'
                    : errorText(response.data) ?? 'حصلت مشكلة، جرب تاني.');
                return;
            }
            applySiteSummary(response.data.site, response.data.verification.token);
        } finally {
            setBusy(null);
        }
    };

    const verify = async () => {
        if (!site || busy !== null || expired) return;
        setBusy('verify');
        setVerifyMessage(null);
        try {
            const response = await api<{ site: PublicSite }>(`/api/v1/sites/${site.id}/verify`, {
                method: 'POST',
                body: JSON.stringify({ method }),
            });
            if (!response.ok || !response.data) {
                const failure = verificationFailure(response.status, response.data);
                setExpired(failure.expired);
                setVerifyMessage(failure.message);
                return;
            }
            applySiteSummary(response.data.site);
        } finally {
            setBusy(null);
        }
    };

    const regenerate = async () => {
        if (!site || busy !== null || !rotationPrompt) return;
        setBusy('rotate');
        setRotationPrompt(false);
        setVerifyMessage(null);
        try {
            const response = await api<{ verification: { token: string } }>(
                `/api/v1/sites/${site.id}/verification-token`,
                { method: 'POST' },
            );
            if (response.status === 409) {
                const list = await api<{ sites: PublicSite[] }>('/api/v1/sites');
                const current = list.data?.sites.find((item) => item.id === site.id);
                if (current?.status === 'verified') {
                    applySiteSummary(current);
                    return;
                }
            }
            if (!response.ok || !response.data) {
                setVerifyMessage(response.status === 0
                    ? 'الاتصال انقطع أثناء طلب القيمة الجديدة. ممكن الطلب يكون وصل؛ راجع التحقق من الموجود قبل تكرار الطلب.'
                    : errorText(response.data) ?? 'مقدرناش نطلب قيمة تحقق جديدة. جرب تاني.');
                return;
            }
            setToken(response.data.verification.token);
            setExpired(false);
            setVerifyMessage('اتعملت قيمة جديدة. بدّل القيمة القديمة المنشورة على موقعك قبل التحقق.');
        } finally {
            setBusy(null);
        }
    };

    const startScan = async () => {
        if (!site || busy !== null || site.status !== 'verified') return;
        setBusy('scan');
        setError(null);
        try {
            const response = await api(`/api/v1/sites/${site.id}/scan`, { method: 'POST' });
            if (!response.ok) {
                setError(response.status === 0
                    ? 'الاتصال انقطع. افتح صفحة الموقع للتأكد من حالة الفحص قبل المحاولة تاني.'
                    : errorText(response.data) ?? 'الفحص ماقدرش يكمل. جرب تاني.');
                return;
            }
            router.push(`/scans/${site.id}`);
        } finally {
            setBusy(null);
        }
    };

    const instruction = getVerificationInstruction(host, method, token);

    return (
        <Shell
            title="إضافة موقع"
            subtitle="الخطوة الأولى دائمًا: إثبات الملكية"
            user={user}
            action={
                <Link href="/dashboard" className="btn btn-ghost">
                    رجوع
                </Link>
            }
        >
            <Stepper stage={stage} />

            {stage === 'url' ? (
                <form className="card" onSubmit={submitUrl} aria-busy={busy === 'create'} style={{ maxWidth: 640 }}>
                    <label className="field">
                        <span className="label">رابط الموقع</span>
                        <input
                            className="input"
                            dir="ltr"
                            placeholder="example.com"
                            inputMode="url"
                            autoComplete="url"
                            spellCheck={false}
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? 'url-error' : 'url-hint'}
                            disabled={busy !== null}
                        />
                        <span className="hint" id="url-hint">
                            بنشيل البروتوكول والمسار لوحدنا. بنقبل النطاق بس.
                        </span>
                    </label>

                    {error ? (
                        <p
                            id="url-error"
                            role="alert"
                            className="callout callout-warn"
                            style={{ marginTop: 12, display: 'flex', gap: 8 }}
                        >
                            <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                            <span>{error}</span>
                        </p>
                    ) : null}

                    <div className="row" style={{ marginTop: 16 }}>
                        <button type="submit" className="btn btn-primary" disabled={busy !== null}>
                            {busy === 'create' ? (
                                <>
                                    <span className="spin" aria-hidden />
                                    بنجهز الموقع…
                                </>
                            ) : (
                                'كمّل'
                            )}
                        </button>
                        <span className="tiny muted">مفيش فحص قبل ما نتحقق من الملكية.</span>
                    </div>
                </form>
            ) : null}

            {stage === 'verify' ? (
                <div className="stack">
                    <section className="card" aria-label="استكمال إثبات الملكية" aria-busy={busy === 'verify' || busy === 'rotate'}>
                        <div className="row-between" style={{ marginBottom: 14 }}>
                            <div>
                                <p className="tiny muted">الموقع</p>
                                <p className="hostname" style={{ fontWeight: 600 }}>
                                    {host}
                                </p>
                            </div>
                            <span className="badge badge-neutral">مستني التحقق</span>
                        </div>

                        <p className="label" style={{ marginBottom: 6 }}>
                            طريقة الإثبات
                        </p>
                        <div className="method-grid" role="group" aria-label="طريقة الإثبات">
                            {METHODS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className="method-card"
                                        aria-pressed={method === item.id}
                                        onClick={() => {
                                            setMethod(item.id);
                                            setVerifyMessage(null);
                                        }}
                                        disabled={busy !== null}
                                    >
                                        <Icon size={17} />
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div style={{ marginTop: 16 }}>
                            <h2 className="h3">{instruction.label}</h2>
                            <p className="tiny muted" style={{ marginTop: 6 }}>المكان المطلوب:</p>
                            <p className="small" style={{ marginBottom: 8, overflowWrap: 'anywhere' }}>
                                <bdi dir="ltr">{instruction.location}</bdi>
                            </p>
                            <ol className="steps" style={{ marginBottom: 12 }}>
                                {instruction.steps.map((step) => <li key={step}>{step}</li>)}
                            </ol>
                            {instruction.value ? (
                                <CopyField key={instruction.value} value={instruction.value} />
                            ) : (
                                <p className="callout small">
                                    لو نشرت القيمة قبل كده، اختار نفس طريقة الإثبات واضغط تحقق. القيمة الأصلية ما بتتخزنش كنص
                                    عندنا، والرجوع للصفحة مش بيغيّرها. لو ضاعت أو انتهت صلاحيتها اطلب قيمة جديدة.
                                </p>
                            )}
                            {expired ? (
                                <p className="callout callout-warn small" role="status" style={{ marginTop: 8 }}>
                                    انتهت صلاحية قيمة الإثبات. اطلب واحدة جديدة وانشرها مكان القديمة.
                                </p>
                            ) : (
                                <p className="tiny muted" style={{ marginTop: 8 }}>
                                    قيمة الإثبات صالحة لمدة ٧ أيام من إصدارها، ومش بتتجدد تلقائيًا.
                                </p>
                            )}
                        </div>

                        {verifyMessage ? (
                            <p
                                className="callout callout-warn"
                                style={{ marginTop: 12, display: 'flex', gap: 8 }}
                                aria-live="polite"
                            >
                                <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                                <span>{verifyMessage}</span>
                            </p>
                        ) : null}

                        <div className="row" style={{ marginTop: 16 }}>
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={verify}
                                disabled={busy !== null || expired}
                            >
                                {busy === 'verify' ? (
                                    <>
                                        <span className="spin" aria-hidden />
                                        بنتحقق…
                                    </>
                                ) : (
                                    'تحقق دلوقتي'
                                )}
                            </button>
                            <button
                                type="button"
                                className="btn btn-quiet"
                                onClick={() => {
                                    setStage('url');
                                    setSite(null);
                                    setToken(null);
                                    setExpired(false);
                                    setRotationPrompt(false);
                                    setVerifyMessage(null);
                                    setError(null);
                                }}
                                disabled={busy !== null}
                            >
                                غيّر الرابط
                            </button>
                        </div>

                        <p className="tiny muted" style={{ marginTop: 10 }}>
                            التحقق بيقرأ الإثبات من موقعك عند الضغط على الزر، ومش بيشغّل فحص الأمان. لو لسه نشرته، استنى شوية.
                        </p>
                        <div className="stack" style={{ marginTop: 14, gap: 8 }}>
                            {!rotationPrompt ? (
                                <button type="button" className="btn btn-ghost btn-sm"
                                    style={{ alignSelf: 'flex-start' }} disabled={busy !== null}
                                    onClick={() => setRotationPrompt(true)}>
                                    {busy === 'rotate' ? 'بنجهز قيمة جديدة…' : 'طلب توكن جديد'}
                                </button>
                            ) : (
                                <div className="callout callout-warn" role="group" aria-label="تأكيد تجديد قيمة الإثبات">
                                    <p className="small" style={{ marginBottom: 8 }}>
                                        طلب قيمة جديدة هيلغي القيمة القديمة فورًا، ولازم تنشر الجديدة مكانها.
                                    </p>
                                    <div className="row" style={{ gap: 8 }}>
                                        <button type="button" className="btn btn-primary btn-sm" disabled={busy !== null}
                                            onClick={regenerate}>أكّد طلب قيمة جديدة</button>
                                        <button type="button" className="btn btn-ghost btn-sm" disabled={busy !== null}
                                            onClick={() => setRotationPrompt(false)}>إلغاء</button>
                                    </div>
                                </div>
                            )}
                        </div>
                        {site ? <Link className="btn btn-quiet btn-sm" href={`/sites/${site.id}`}>أكمل لاحقًا من صفحة الموقع</Link> : null}
                    </section>
                </div>
            ) : null}

            {stage === 'done' ? (
                <div className="card fade-in" aria-busy={busy === 'scan'}>
                    <div className="row" style={{ gap: 10, color: 'var(--teal-ink)' }}>
                        <IconCheckCircle size={22} />
                        <h2 className="h3" style={{ color: 'inherit' }}>الملكية اتأكدت</h2>
                    </div>
                    <p className="small muted" style={{ marginTop: 6 }}>
                        {host} بقى جاهز للفحص. الفحص بياخد من ثواني لدقيقة حسب سرعة الموقع.
                    </p>

                    {error ? (
                        <p
                            className="callout callout-warn"
                            style={{ marginTop: 12, display: 'flex', gap: 8 }}
                            aria-live="polite"
                        >
                            <IconAlert size={18} style={{ flex: 'none', marginTop: 3 }} />
                            <span>{error}</span>
                        </p>
                    ) : null}

                    <div className="row" style={{ marginTop: 16 }}>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={startScan}
                            disabled={busy !== null || !site}
                        >
                            {busy === 'scan' ? (
                                <>
                                    <span className="spin" aria-hidden />
                                    بنفحص الموقع… استنى
                                </>
                            ) : (
                                'افحص الموقع دلوقتي'
                            )}
                        </button>
                        {site ? (
                            <Link href={`/sites/${site.id}`} className="btn btn-ghost">
                                صفحة الموقع
                            </Link>
                        ) : null}
                        <Link href="/dashboard" className="btn btn-quiet">
                            لوحة التحكم
                        </Link>
                    </div>
                </div>
            ) : null}
        </Shell>
    );
}
