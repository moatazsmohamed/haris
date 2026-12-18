'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { checkHost, verifyTokenFor } from '@/lib/validate';
import {
    IconAlert,
    IconCheck,
    IconCheckCircle,
    IconChevron,
    IconCopy,
    IconFileText,
    IconGlobe,
    IconKey,
} from '@/components/icons';

type Method = 'dns_txt' | 'html_file' | 'meta_tag';
type Stage = 'url' | 'verify' | 'checking' | 'done' | 'pending' | 'error';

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
    const step = stage === 'url' ? 1 : stage === 'done' ? 3 : 2;
    const items = ['اكتب الرابط', 'أثبت الملكية', 'ابدأ الفحص'];

    return (
        <div className="stepper" aria-label="خطوات إضافة الموقع">
            {items.map((label, index) => {
                const number = index + 1;
                const state = number < step ? 'done' : number === step ? 'current' : 'upcoming';
                return (
                    <span key={label} style={{ display: 'contents' }}>
                        <span className="stepper-item" data-state={state}>
                            <span className="dot">
                                {state === 'done' ? <IconCheck size={12} /> : number}
                            </span>
                            {label}
                        </span>
                        {index < items.length - 1 ? (
                            <IconChevron size={14} className="stepper-sep" style={{ transform: 'rotate(90deg)' }} />
                        ) : null}
                    </span>
                );
            })}
        </div>
    );
}

export default function AddSitePage() {
    const [stage, setStage] = useState<Stage>('url');
    const [input, setInput] = useState('');
    const [host, setHost] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [method, setMethod] = useState<Method>('dns_txt');
    const [forced, setForced] = useState<'success' | 'pending' | 'error'>('success');

    const submitUrl = (event: React.FormEvent) => {
        event.preventDefault();
        const result = checkHost(input);
        if (!result.ok) {
            setError(result.message);
            return;
        }
        setError(null);
        setHost(result.host);
        setStage('verify');
    };

    const startVerification = () => {
        setStage('checking');
        setTimeout(() => {
            if (forced === 'success') setStage('done');
            else if (forced === 'pending') setStage('pending');
            else setStage('error');
        }, 1400);
    };

    const token = host ? verifyTokenFor(host) : '';

    const instructions: Record<Method, { label: string; value: string; hint: string }> = {
        dns_txt: {
            label: `سجل TXT على _haris.${host || 'example.com'}`,
            value: token,
            hint: 'من لوحة الـDNS عند مزوّد النطاق. الانتشار بياخد من دقايق لساعات.',
        },
        html_file: {
            label: `ملف على https://${host || 'example.com'}/.well-known/${token.replace('haris-verify=', 'haris-')}.txt`,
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
                        <button type="submit" className="btn btn-primary">
                            كمّل
                        </button>
                        <span className="tiny muted">مفيش فحص قبل ما نتحقق من الملكية.</span>
                    </div>
                </form>
            ) : null}

            {stage === 'verify' || stage === 'checking' ? (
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
                        </div>

                        <div className="row" style={{ marginTop: 16 }}>
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={startVerification}
                                disabled={stage === 'checking'}
                            >
                                {stage === 'checking' ? (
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
                                onClick={() => setStage('url')}
                                disabled={stage === 'checking'}
                            >
                                غيّر الرابط
                            </button>
                        </div>

                        <p className="tiny muted" style={{ marginTop: 10 }}>
                            لو لسه معمول دلوقتي، استنى دقايق. إحنا بنقرا السجل مباشرة كل مرة تدوس تحقق.
                        </p>
                    </div>

                    <div className="panel">
                        <p className="tiny" style={{ fontWeight: 600, marginBottom: 6 }}>
                            محاكاة الحالات (للتجربة بس — مفيش تحقق حقيقي هنا لسه)
                        </p>
                        <div className="row" style={{ gap: 6 }}>
                            {(['success', 'pending', 'error'] as const).map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    className={`filter-chip`}
                                    aria-pressed={forced === value}
                                    onClick={() => setForced(value)}
                                >
                                    {value === 'success' ? 'نجاح' : value === 'pending' ? 'لسه مش منتشر' : 'خطأ'}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            ) : null}

            {stage === 'done' ? (
                <div className="card fade-in">
                    <div className="row" style={{ gap: 10, color: 'var(--teal-ink)' }}>
                        <IconCheckCircle size={22} />
                        <h3 style={{ color: 'inherit' }}>الملكية اتأكدت</h3>
                    </div>
                    <p className="small muted" style={{ marginTop: 6 }}>
                        {host} بقى جاهز للفحص. أول فحص بيتشغّل تلقائي، والفحص الجاي بعد أسبوع.
                    </p>
                    <div className="row" style={{ marginTop: 16 }}>
                        <Link href="/scans/icpc-hub" className="btn btn-primary">
                            شوف شكل التقرير
                        </Link>
                        <Link href="/dashboard" className="btn btn-ghost">
                            لوحة التحكم
                        </Link>
                    </div>
                </div>
            ) : null}

            {stage === 'pending' ? (
                <div className="card fade-in">
                    <div className="row" style={{ gap: 10 }}>
                        <IconAlert size={20} />
                        <h3>لسه ما لقيناش التوكن</h3>
                    </div>
                    <p className="small muted" style={{ marginTop: 6 }}>
                        السجل مش منتشر أو القيمة مش مطابقة. استنى شوية وجرب تاني، أو بدّل طريقة الإثبات.
                    </p>
                    <div className="row" style={{ marginTop: 16 }}>
                        <button type="button" className="btn btn-primary" onClick={() => setStage('verify')}>
                            جرب تاني
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => setStage('verify')}>
                            بدّل الطريقة
                        </button>
                    </div>
                </div>
            ) : null}

            {stage === 'error' ? (
                <div className="card fade-in">
                    <div className="row" style={{ gap: 10, color: 'var(--sev-critical)' }}>
                        <IconAlert size={20} />
                        <h3 style={{ color: 'inherit' }}>التحقق اتوقف</h3>
                    </div>
                    <p className="small muted" style={{ marginTop: 6 }}>
                        النطاق مش رادّ على الاستعلام، أو عدد المحاولات خلص. المحاولات محدودة بـ١٠ في الساعة
                        لكل موقع.
                    </p>
                    <div className="row" style={{ marginTop: 16 }}>
                        <button type="button" className="btn btn-ghost" onClick={() => setStage('verify')}>
                            رجوع
                        </button>
                    </div>
                </div>
            ) : null}
        </Shell>
    );
}
