import { currentUser, fail, ok } from '@/lib/api';

export async function GET(request: Request) {
    const user = await currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 401);
    return ok({ user });
}
