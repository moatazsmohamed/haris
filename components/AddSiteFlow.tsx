'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { checkHost } from '@/lib/validate';
import type { PublicSite } from '@/lib/dto';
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

type Method = 'dns_txt' | 'html_file' | 'meta_tag';
type Stage = 'url' | 'verify' | 'done';

type ApiResponse<T> = { ok: boolean; status: number; data: T | null };

async function call<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
    const response = await fetch(path, {
        ...init,
        headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    });
    const data = (await response.json().catch(() => null)) as T | null;
    return { ok: response.ok, status: response.status, data };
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
    { id: 'html_file', label: 'ملف HTML', icon: IconFileText },
    { id: 'meta_tag', label: 'وسم meta', icon: IconKey },
];

function CopyField({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <div className="stack" style={{ gap: 6 }}>
            <pre className="code">{value}</pre>
            <button
                type="button"
                className="btn btn-quiet btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(value);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1600);
                    } catch {
                        setCopied(false);
                    }
                }}
            >
                {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                {copied ? 'اتنسخ' : 'انسخ'}
            </button>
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
                        <span className="stepper-item" data-state={state}>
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

export function AddSiteFlow({ user }: { user: { email: string } }) {
    const router = useRouter();
    const [stage, setStage] = useState<Stage>('url');
    const [input, setInput] = useState('');
    const [host, setHost] = useState('');
    const [site, setSite] = useState<PublicSite | null>(null);
    const [token, setToken] = useState('');
    const [method, setMethod] = useState<Method>('dns_txt');
    const [busy, setBusy] = useState<null | 'create' | 'verify' | 'scan'>(null);
    const [error, setError] = useState<string | null>(null);
    const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
    const bootstrapped = useRef(false);

    const api = async <T,>(path: string, init?: RequestInit): Promise<ApiResponse<T>> => {
        const result = await call<T>(path, init);
        if (result.status === 401) router.push('/login');
        return result;
    };

    // لو جاي من صفحة موقع موجود (?site=id): نجيب التوكن من جديد ونكمل التحقق.
    useEffect(() => {
        if (bootstrapped.current) return;
        bootstrapped.current = true;
        const siteId = new URLSearchParams(window.location.search).get('site');
        if (!siteId) return;

        (async () => {
            setBusy('create');
            const list = await api<{ sites: PublicSite[] }>('/api/v1/sites');
            const existing = list.data?.sites.find((item) => item.id === siteId);
            if (!existing) {
                setBusy(null);
                return;
            }
            setHost(existing.hostname);
            setSite(existing);
            if (existing.status === 'verified') {
                setStage('done');
                setBusy(null);
                return;
            }
            const regen = await api<{ verification: { token: string } }>(
                `/api/v1/sites/${existing.id}/verification-token`,
                { method: 'POST' },
            );
            if (regen.ok && regen.data) {
                setToken(regen.data.verification.token);
                setStage('verify');
            } else {
                setError(errorText(regen.data) ?? 'مقدرناش نجيب توكن تحقق جديد. جرب تاني.');
            }
            setBusy(null);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const submitUrl = async (event: React.FormEvent) => {
        event.preventDefault();
        const check = checkHost(input);
        if (!check.ok) {
            setError(check.message);
            return;
        }

        setError(null);
        setBusy('create');
        const response = await api<{ site: PublicSite; verification: { token: string } }>('/api/v1/sites', {
            method: 'POST',
            body: JSON.stringify({ hostname: check.host }),
        });

        if (response.status === 409) {
            const list = await api<{ sites: PublicSite[] }>('/api/v1/sites');
            const existing = list.data?.sites.find((item) => item.hostname === check.host);
            if (existing?.status === 'verified') {
                setHost(check.host);
                setSite(existing);
                setStage('done');
                setBusy(null);
                return;
            }
            if (existing) {
                const regen = await api<{ verification: { token: string } }>(
                    `/api/v1/sites/${existing.id}/verification-token`,
                    { method: 'POST' },
                );
                if (regen.ok && regen.data) {
                    setHost(check.host);
                    setSite(existing);
                    setToken(regen.data.verification.token);
                    setStage('verify');
                    setBusy(null);
                    return;
                }
            }
            setError('الموقع ده مضاف عندك قبل كده، ومقدرناش نجدد توكن التحقق. جرب تاني.');
            setBusy(null);
            return;
        }

        if (!response.ok || !response.data) {
            setError(errorText(response.data) ?? 'حصلت مشكلة، جرب تاني.');
            setBusy(null);
            return;
        }

        setHost(check.host);
        setSite(response.data.site);
        setToken(response.data.verification.token);
        setStage('verify');
        setBusy(null);
    };

    const verify = async () => {
        if (!site) return;
        setBusy('verify');
        setVerifyMessage(null);
        const response = await api<{ site: PublicSite }>(`/api/v1/sites/${site.id}/verify`, {
            method: 'POST',
            body: JSON.stringify({ method }),
        });
        setBusy(null);
        if (!response.ok || !response.data) {
            setVerifyMessage(errorText(response.data) ?? 'التحقق فشل، جرب تاني.');
            return;
        }
        setSite(response.data.site);
        setStage('done');
    };

    const startScan = async () => {
        if (!site) return;
        setBusy('scan');
        setError(null);
        const response = await api(`/api/v1/sites/${site.id}/scan`, { method: 'POST' });
        if (!response.ok) {
            setBusy(null);
            setError(errorText(response.data) ?? 'الفحص ماقدرش يكمل. جرب تاني.');
            return;
        }
        router.push(`/scans/${site.id}`);
    };

    const instructions: Record<Method, { label: string; value: string; hint: string }> = {
        dns_txt: {
            label: `سجل TXT على _haris.${host || 'example.com'}`,
            value: token,
            hint: 'من لوحة الـDNS عند مزوّد النطاق. الانتشار بياخد من دقايق لساعات.',
        },
        html_file: {
            label: `ملف على https://${host || 'example.com'}/.well-known/haris-verify.txt`,
            value: token,
            hint: 'أنشئ الملف بالمحتوى ده بالظبط، من غير أي سطور زيادة.',
        },
        meta_tag: {
            label: 'وسم في رأس الصفحة الرئيسية',
            value: `<meta name="haris-verify" content="${token.replace('haris-verify=', '')}">`,
            hint: 'بيتحط جوه وسم head في الصفحة الرئيسية.',
        },
    };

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
                <form className="card" onSubmit={submitUrl} style={{ maxWidth: 640 }}>
                    <label className="field">
                        <span className="label">رابط الموقع</span>
                        <input
                            className="input"
                            dir="ltr"
                            placeholder="example.com"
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
                    <div className="card">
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
                                        onClick={() => setMethod(item.id)}
                                    >
                                        <Icon size={17} />
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div style={{ marginTop: 16 }}>
                            <p className="small" style={{ fontWeight: 600 }}>
                                {instructions[method].label}
                            </p>
                            <p className="tiny muted" style={{ marginBottom: 8 }}>
                                {instructions[method].hint}
                            </p>
                            <CopyField value={instructions[method].value} />
                            <p className="tiny muted" style={{ marginTop: 8 }}>
                                التوكن صالح ٧ أيام. لو ضاع، رجّع من لوحة التحكم وهنجيب واحد جديد.
                            </p>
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
                                disabled={busy !== null}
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
                                    setVerifyMessage(null);
                                }}
                                disabled={busy !== null}
                            >
                                غيّر الرابط
                            </button>
                        </div>

                        <p className="tiny muted" style={{ marginTop: 10 }}>
                            إحنا بنقرا السجل من موقعك مباشرة كل مرة تدوس تحقق. لو لسه معمول دلوقتي، استنى
                            دقايق.
                        </p>
                    </div>
                </div>
            ) : null}

            {stage === 'done' ? (
                <div className="card fade-in">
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
