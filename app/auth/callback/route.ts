import { isDemo } from '@/lib/security/config';
import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (isDemo()) return NextResponse.redirect(new URL('/auth', url.origin));
  const next = url.searchParams.get('next') || '/dashboard';
  const safe =
    next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : '/dashboard';
  const code = url.searchParams.get('code');
  if (code) {
    const db = await supabaseServer();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safe, url.origin));
  }
  return NextResponse.redirect(
    new URL('/auth?error=Verification%20link%20expired.%20Request%20a%20new%20one.', url.origin),
  );
}
