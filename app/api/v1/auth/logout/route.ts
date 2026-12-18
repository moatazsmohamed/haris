import { NextResponse } from 'next/server';
import { requireSameOrigin } from '@/lib/api';
import { clearedSessionCookie, readCookie, SESSION_COOKIE, sha256 } from '@/lib/auth';
import { getRepo } from '@/lib/repo-provider';

export async function POST(request: Request) {
    const crossOrigin = requireSameOrigin(request);
    if (crossOrigin) return crossOrigin;

    const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    if (token) (await getRepo()).deleteSession(sha256(token));
    const response = NextResponse.json({ ok: true });
    response.headers.append('set-cookie', clearedSessionCookie());
    return response;
}
