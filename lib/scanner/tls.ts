import tls from 'node:tls';
import type { Finding } from './types';
import { RULES_BY_CODE } from './rules';

export interface TlsInfo {
    authorized: boolean;
    authorizationError: string | null;
    protocol: string | null;
    cipher: string | null;
    issuer: string | null;
    validFrom: string | null;
    validTo: string | null;
    daysRemaining: number | null;
    sanMatchesHost: boolean;
    error: string | null;
}

const WEAK_PROTOCOLS = new Set(['TLSv1', 'TLSv1.1']);

function make(code: string, detail: Record<string, unknown>, evidence: Record<string, unknown> = {}): Finding {
    const rule = RULES_BY_CODE[code];
    return { code, category: rule.category, severity: rule.severity, title: rule.title, detail, evidence };
}

function firstString(value: string | string[] | undefined): string | null {
    if (!value) return null;
    return Array.isArray(value) ? (value[0] ?? null) : value;
}

function sanMatches(subjectAltName: string | undefined, host: string): boolean {
    if (!subjectAltName) return false;
    const names = subjectAltName
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.toLowerCase().startsWith('dns:'))
        .map((part) => part.slice(4).toLowerCase());

    return names.some((name) => {
        if (name === host) return true;
        if (name.startsWith('*.')) {
            const suffix = name.slice(2);
            const [first, ...rest] = host.split('.');
            return Boolean(first) && rest.join('.') === suffix;
        }
        return false;
    });
}

/**
 * بنتصل بالعنوان اللي اتحل مرة واحدة (مش باسم النطاق) عشان نمنع DNS rebinding،
 * وبنستخدم servername عشان الشهادة تتحقق من النطاق الصح.
 */
export function inspectTls(host: string, address: string, timeoutMs = 10000): Promise<TlsInfo> {
    return new Promise((resolve) => {
        let settled = false;
        const done = (info: TlsInfo) => {
            if (settled) return;
            settled = true;
            resolve(info);
        };

        const socket = tls.connect(
            { host: address, port: 443, servername: host, rejectUnauthorized: false, timeout: timeoutMs },
            () => {
                try {
                    const certificate = socket.getPeerCertificate(true);
                    const validTo = certificate.valid_to ? new Date(certificate.valid_to) : null;
                    const daysRemaining = validTo
                        ? Math.floor((validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                        : null;

                    done({
                        authorized: socket.authorized,
                        authorizationError: socket.authorizationError ? String(socket.authorizationError) : null,
                        protocol: socket.getProtocol(),
                        cipher: socket.getCipher()?.name ?? null,
                        issuer: firstString(certificate.issuer?.O) ?? firstString(certificate.issuer?.CN) ?? null,
                        validFrom: certificate.valid_from ?? null,
                        validTo: certificate.valid_to ?? null,
                        daysRemaining,
                        sanMatchesHost: sanMatches(certificate.subjectaltname, host),
                        error: null,
                    });
                } catch (error) {
                    done({
                        authorized: false,
                        authorizationError: null,
                        protocol: null,
                        cipher: null,
                        issuer: null,
                        validFrom: null,
                        validTo: null,
                        daysRemaining: null,
                        sanMatchesHost: false,
                        error: error instanceof Error ? error.message : 'TLS_INSPECTION_FAILED',
                    });
                } finally {
                    socket.end();
                }
            },
        );

        socket.on('timeout', () => {
            socket.destroy();
            done({
                authorized: false,
                authorizationError: null,
                protocol: null,
                cipher: null,
                issuer: null,
                validFrom: null,
                validTo: null,
                daysRemaining: null,
                sanMatchesHost: false,
                error: 'TLS_TIMEOUT',
            });
        });

        socket.on('error', (error: Error) => {
            done({
                authorized: false,
                authorizationError: null,
                protocol: null,
                cipher: null,
                issuer: null,
                validFrom: null,
                validTo: null,
                daysRemaining: null,
                sanMatchesHost: false,
                error: error.message,
            });
        });
    });
}

export interface TlsAnalysis {
    awarded: number;
    max: number;
    findings: Finding[];
    info: TlsInfo;
    reachable: boolean;
}

/** ٢٥ نقطة: شهادة صالحة ١٢، صلاحية متبقية ٥، إصدار تشفير ٨. */
export function analyzeTls(info: TlsInfo): TlsAnalysis {
    const findings: Finding[] = [];
    let awarded = 0;

    if (info.error) {
        findings.push(make('TLS_CERT_INVALID', { error: info.error }, { error: info.error }));
        return { awarded: 0, max: 25, findings, info, reachable: false };
    }

    const certValid = info.authorized && info.sanMatchesHost && (info.daysRemaining ?? -1) >= 0;
    if (certValid) {
        awarded += 12;
    } else {
        findings.push(
            make(
                'TLS_CERT_INVALID',
                {
                    authorized: info.authorized,
                    authorizationError: info.authorizationError,
                    sanMatchesHost: info.sanMatchesHost,
                    daysRemaining: info.daysRemaining,
                },
                { issuer: info.issuer, validTo: info.validTo },
            ),
        );
    }

    if ((info.daysRemaining ?? 0) > 30) {
        awarded += 5;
    } else if (certValid) {
        findings.push(
            make('TLS_CERT_EXPIRING', { daysRemaining: info.daysRemaining }, { validTo: info.validTo }),
        );
    }

    if (info.protocol && WEAK_PROTOCOLS.has(info.protocol)) {
        findings.push(make('TLS_PROTOCOL_WEAK', { protocol: info.protocol }, { cipher: info.cipher }));
    } else {
        awarded += 8;
    }

    return { awarded, max: 25, findings, info, reachable: true };
}
