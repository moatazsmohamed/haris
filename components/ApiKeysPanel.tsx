'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ApiKeyView } from '@/lib/repo';
import { IconAlert, IconCheck, IconCopy, IconKey, IconPlus } from './icons';

function formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

export function ApiKeysPanel() {
    const [keys, setKeys] = useState<ApiKeyView[]>([]);
    const [name, setName] = useState('');
    const [createdKey, setCreatedKey] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        const response = await fetch('/api/v1/api-keys');
        if (!response.ok) return;
        const data = (await response.json()) as { keys: ApiKeyView[] };
        setKeys(data.keys);
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const createKey = async (event: React.FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const response = await fetch('/api/v1/api-keys', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ name }),
            });
            const data = (await response.json().catch(() => null)) as
                | { key?: string; error?: { message?: string } }
                | null;
            if (!response.ok || !data?.key) throw new Error(data?.error?.message ?? 'حصلت مشكلة، جرب تاني.');
            setCreatedKey(data.key);
            setName('');
            await load();
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'حصلت مشكلة، جرب تاني.');
        } finally {
            setBusy(false);
        }
    };

    const revoke = async (id: string) => {
        setBusy(true);
        await fetch(`/api/v1/api-keys/${id}`, { method: 'DELETE' });
        setBusy(false);
        await load();
    };

    return (
        <div className="card">
            <div className="row-between" style={{ marginBottom: 8 }}>
                <h2 className="h3">مفاتيح الـAPI</h2>
                <span className="badge badge-neutral">{keys.length}</span>
            </div>
            <p className="muted small" style={{ marginBottom: 12 }}>
                المفتاح بيشتغل زي الجلسة في هيدر <span className="num">Authorization: Bearer …</span> والمفتاح
                الكامل بيظهر مرة واحدة بس.
            </p>

            <form onSubmit={createKey} className="row" style={{ gap: 8 }}>
                <input
                    className="input"
                    style={{ flex: 1, minWidth: 150 }}
                    placeholder="اسم المفتاح، مثال: سكريبت المتابعة"
                    value={name}
                    maxLength={60}
                    onChange={(event) => setName(event.target.value)}
                    aria-label="اسم المفتاح"
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    {busy ? <span className="spin" aria-hidden /> : <IconPlus size={15} />}
                    اعمل مفتاح
                </button>
            </form>

            {error ? (
                <p className="form-error" style={{ marginTop: 10 }} role="alert">
                    <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
                    <span>{error}</span>
                </p>
            ) : null}

            {createdKey ? (
                <div className="callout callout-warn" style={{ marginTop: 12 }}>
                    <p style={{ fontWeight: 600, marginBottom: 6 }}>
                        <IconAlert size={15} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} />
                        انسخ المفتاح دلوقتي — مش هتشوفه تاني.
                    </p>
                    <pre className="code">{createdKey}</pre>
                    <div className="row" style={{ gap: 8, marginTop: 6 }}>
                        <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            onClick={async () => {
                                try {
                                    await navigator.clipboard.writeText(createdKey);
                                    setCopied(true);
                                    setTimeout(() => setCopied(false), 1600);
                                } catch {
                                    setCopied(false);
                                }
                            }}
                        >
                            {copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
                            {copied ? 'اتنسخ' : 'انسخ'}
                        </button>
                        <button type="button" className="btn btn-quiet btn-sm" onClick={() => setCreatedKey(null)}>
                            تمام، حفظته
                        </button>
                    </div>
                </div>
            ) : null}

            <div className="stack" style={{ gap: 0, marginTop: 8 }}>
                {keys.map((key) => (
                    <div
                        key={key.id}
                        className="row-between"
                        style={{ padding: '0.55rem 0', borderTop: '1px solid var(--hairline)' }}
                    >
                        <div style={{ minWidth: 0 }}>
                            <p className="small" style={{ fontWeight: 600 }}>
                                {key.name}
                            </p>
                            <p className="tiny muted">
                                <span className="num">haris_{key.prefix}_…</span> · اتعمل {formatDate(key.createdAt)} · آخر
                                استخدام {formatDate(key.lastUsedAt)}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            onClick={() => revoke(key.id)}
                            disabled={busy}
                        >
                            إلغاء
                        </button>
                    </div>
                ))}
                {keys.length === 0 ? (
                    <p className="small muted row" style={{ gap: 8, marginTop: 8 }}>
                        <IconKey size={16} /> مفيش مفاتيح لسه.
                    </p>
                ) : null}
            </div>
        </div>
    );
}
