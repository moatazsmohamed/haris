import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notificationForScan } from '../lib/notifications';
import type { ScanResult } from '../lib/scanner/types';

function scan(partial: Partial<ScanResult> = {}): ScanResult {
    return {
        host: 'example.com',
        status: 'succeeded',
        startedAt: '2026-12-18T10:00:00.000Z',
        finishedAt: '2026-12-18T10:00:05.000Z',
        durationMs: 5000,
        requestCount: 3,
        categories: [],
        findings: [],
        score: 80,
        grade: 'B',
        cappedBy: null,
        provisional: false,
        ...partial,
    };
}

test('أول فحص مفيش تنبيه ليه', () => {
    assert.equal(notificationForScan(undefined, scan()), null);
});

test('نزول الدرجة بيطلّع تنبيه score_drop', () => {
    const notification = notificationForScan(scan({ score: 80 }), scan({ score: 72 }));
    assert.equal(notification?.kind, 'score_drop');
    assert.deepEqual(notification?.payload, { from: 80, to: 72 });
});

test('ثغرة حرجة جديدة أهم من نزول الدرجة', () => {
    const before = scan({ score: 80, findings: [] });
    const after = scan({
        score: 55,
        findings: [
            {
                code: 'TLS_CERT_INVALID',
                category: 'tls',
                severity: 'critical',
                title: 'شهادة غير صالحة',
                detail: {},
                evidence: {},
            },
        ],
    });
    const notification = notificationForScan(before, after);
    assert.equal(notification?.kind, 'new_critical');
    assert.deepEqual(notification?.payload, { codes: ['TLS_CERT_INVALID'] });
});

test('حرجة موجودة قبل كده مش بتعتبر جديدة', () => {
    const finding = {
        code: 'TLS_CERT_INVALID',
        category: 'tls' as const,
        severity: 'critical' as const,
        title: 'شهادة غير صالحة',
        detail: {},
        evidence: {},
    };
    const notification = notificationForScan(scan({ score: 80, findings: [finding] }), scan({ score: 70, findings: [finding] }));
    assert.equal(notification?.kind, 'score_drop');
});

test('نفس الدرجة أو أعلى مفيش تنبيه', () => {
    assert.equal(notificationForScan(scan({ score: 80 }), scan({ score: 80 })), null);
    assert.equal(notificationForScan(scan({ score: 80 }), scan({ score: 90 })), null);
});
