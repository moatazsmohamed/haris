import { currentUser, fail, ok, requireSameOrigin } from '@/lib/api';
import { getRepo } from '@/lib/repo-provider';

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);

    const { id } = await context.params;
    const repo = await getRepo();
    await repo.revokeApiKey(user.id, id);
    return ok({ revoked: true });
}
