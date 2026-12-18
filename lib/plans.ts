/** الباقات وأسعارها — نفس القيم المزروعة في جدول plans. */

export type PlanCode = 'free' | 'monthly' | 'yearly';

export interface Plan {
    code: PlanCode;
    nameAr: string;
    priceEgp: number;
    maxSites: number;
    scansPerMonth: number;
    scanIntervalDays: number;
}

export const PLANS: Record<PlanCode, Plan> = {
    free: { code: 'free', nameAr: 'مجاني', priceEgp: 0, maxSites: 1, scansPerMonth: 8, scanIntervalDays: 7 },
    monthly: { code: 'monthly', nameAr: 'شهري', priceEgp: 199, maxSites: 5, scansPerMonth: 150, scanIntervalDays: 1 },
    yearly: { code: 'yearly', nameAr: 'سنوي', priceEgp: 1990, maxSites: 5, scansPerMonth: 1800, scanIntervalDays: 1 },
};

export function isPlanCode(value: unknown): value is PlanCode {
    return value === 'free' || value === 'monthly' || value === 'yearly';
}

export function periodEndFor(code: PlanCode, from = new Date()): Date {
    const end = new Date(from);
    if (code === 'monthly') end.setMonth(end.getMonth() + 1);
    if (code === 'yearly') end.setFullYear(end.getFullYear() + 1);
    return end;
}
