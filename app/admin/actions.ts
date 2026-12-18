'use server';

import { revalidatePath } from 'next/cache';
import { getRepo } from '@/lib/repo-provider';
import { isAdmin, requireUser } from '@/lib/session';
import { normalizeHostInput } from '@/lib/validate';

export async function addBlockedDomainAction(formData: FormData) {
    const user = await requireUser();
    if (!isAdmin(user)) return;

    let domain: string;
    try {
        domain = normalizeHostInput(String(formData.get('domain') ?? ''));
    } catch {
        return;
    }
    if (!domain.includes('.')) return;

    const reason = String(formData.get('reason') ?? '').trim().slice(0, 200) || 'طلب صاحب النطاق';
    const repo = await getRepo();
    await repo.addBlockedDomain(domain, reason, 'owner_request');
    revalidatePath('/admin');
}

export async function removeBlockedDomainAction(formData: FormData) {
    const user = await requireUser();
    if (!isAdmin(user)) return;

    const domain = String(formData.get('domain') ?? '').trim();
    if (!domain) return;

    const repo = await getRepo();
    await repo.removeBlockedDomain(domain);
    revalidatePath('/admin');
}
