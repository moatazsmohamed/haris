import { NextResponse } from 'next/server';
import { clearedSessionCookie, readCookie, SESSION_COOKIE, sha256 } from '@/lib/auth';
import { deleteSession } from '@/lib/store';

export async function POST(request: Request) {
    const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    if (token) deleteSession(sha256(token));
    const response = NextResponse.json({ ok: true });
    response.headers.append('set-cookie', clearedSessionCookie());
    return response;
}
