import { AddSiteFlow } from '@/components/AddSiteFlow';
import { requireUser } from '@/lib/session';

export const metadata = { title: 'إضافة موقع — حارس' };

export default async function AddSitePage() {
    const user = await requireUser();
    return <AddSiteFlow user={user} />;
}
