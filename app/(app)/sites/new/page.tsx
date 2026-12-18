'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { checkHost, verifyTokenFor } from '@/lib/validate';
import { IconAlert, IconCheck, IconCopy } from '@/components/icons';

type Method = 'dns_txt' | 'html_file' | 'meta_tag';
type Stage = 'url' | 'verify' | 'checking' | 'done' | 'pending' | 'error';

const METHODS: { id: Method; label: string }[] = [
    { id: 'dns_txt', label: 'سجل TXT' },
    { id: 'html_file', label: 'ملف HTML' },
    { id: 'meta_tag', label: 'وسم meta' },
];

function CopyField({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <div className="stack" style={{ gap: 6 }}>
            <pre className="code">{value}</pre>
            <button
                type="button"
                className="btn btn-quiet"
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
                <IconCopy size={16} />
                {copied ? 'اتنسخ' : 'انسخ'}
            </button>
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
            <ol className="steps" style={{ marginBottom: '1.25rem' }}>
                <li>
                    <span style={{ fontWeight: stage === 'url' ? 600 : 400, color: stage === 'url' ? 'var(--forest)' : 'var(--muted)' }}>
                        اكتب الرابط
                    </span>
                </li>
                <li>
                    <span style={{ fontWeight: stage === 'verify' ? 600 : 400, color: stage === 'verify' ? 'var(--forest)' : 'var(--muted)' }}>
                        أثبت الملكية
                    </span>
                </li>
                <li>
                    <span style={{ fontWeight: stage === 'done' ? 600 : 400, color: stage === 'done' ? 'var(--forest)' : 'var(--muted)' }}>
                        ابدأ الفحص
                    </span>
                </li>
            </ol>

            {stage === 'url' ? (
                <form className="card" onSubmit={submitUrl}>
                    <label className="field">
                        <span className="label">رابط الموقع</span>
                        <input
                            className="input"
                            dir="ltr"
                            placeholder="example.com"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? 'url-error' : undefined}
                        />
                        <span className="hint">بنشيل البروتوكول والمسار لوحدنا. بنقبل النطاق بس.</span>
                    </label>

                    {error ? (
                        <p id="url-error" className="callout callout-warn" style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                            <IconAlert size={18} />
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
                        <div className="row-between" style={{ marginBottom: 12 }}>
                            <div>
                                <p className="tiny muted">الموقع</p>
                                <p style={{ fontWeight: 600 }} dir="ltr">
                                    {host}
                                </p>
                            </div>
                            <span className="badge badge-neutral">مستني التحقق</span>
                        </div>

                        <div className="tabs" role="tablist" aria-label="طريقة الإثبات">
                            {METHODS.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    className="tab"
                                    aria-selected={method === item.id}
                                    onClick={() => setMethod(item.id)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ marginTop: 14 }}>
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
                                {stage === 'checking' ? 'بنتحقق…' : 'تحقق دلوقتي'}
                            </button>
                            <button type="button" className="btn btn-quiet" onClick={() => setStage('url')}>
                                غيّر الرابط
                            </button>
                        </div>

                        <p className="tiny muted" style={{ marginTop: 10 }}>
                            لو لسه معمول دلوقتي، استنى دقايق. إحنا بنقرا السجل مباشرة كل مرة تدوس تحقق.
                        </p>
                    </div>

                    <div className="panel">
                        <p className="tiny" style={{ fontWeight: 600, marginBottom: 6 }}>
                            عرض الحالات (للتجربة)
                        </p>
                        <div className="row" style={{ gap: 6 }}>
                            {(['success', 'pending', 'error'] as const).map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    className={`badge ${forced === value ? 'badge-forest' : 'badge-neutral'}`}
                                    style={{ border: 0, cursor: 'pointer' }}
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
                <div className="card">
                    <div className="row" style={{ gap: 10, color: 'var(--teal-ink)' }}>
                        <IconCheck size={20} />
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
                <div className="card">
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
                <div className="card">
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
