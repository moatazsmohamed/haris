import { Shell } from '@/components/Shell';
import { ApiKeysPanel } from '@/components/ApiKeysPanel';
import { isAdmin, requireUser } from '@/lib/session';

export const metadata = { title: 'الإعدادات — حارس' };

export default async function SettingsPage() {
    const user = await requireUser();

    return (
        <Shell title="الإعدادات" subtitle="حسابك ومفاتيح الـAPI" user={user}>
            <div className="grid grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                    <h2 className="h3" style={{ marginBottom: 12 }}>الحساب</h2>
                    <div className="stack" style={{ gap: 10 }}>
                        <div className="row-between small">
                            <span className="muted">الإيميل</span>
                            <span dir="ltr">{user.email}</span>
                        </div>
                        <div className="row-between small">
                            <span className="muted">الإيميل متحقق</span>
                            {user.emailVerified ? (
                                <span className="badge badge-teal">أيوه</span>
                            ) : (
                                <span className="badge badge-medium">لسه</span>
                            )}
                        </div>
                        <div className="row-between small">
                            <span className="muted">الدور</span>
                            <span className="badge badge-neutral">{isAdmin(user) ? 'أدمن' : 'صاحب حساب'}</span>
                        </div>
                    </div>
                </div>

                <ApiKeysPanel />
            </div>
        </Shell>
    );
}
