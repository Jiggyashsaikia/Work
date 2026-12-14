import { NextResponse } from 'next/server';
import { cloudConfigured, isDemo } from '@/lib/security/config';
import { supabaseServer } from '@/lib/supabase/server';
export async function GET() {
  if (isDemo() || !cloudConfigured())
    return NextResponse.json({ user: null, demo: isDemo(), configured: false });
  try {
    const db = await supabaseServer();
    const {
      data: { user },
    } = await db.auth.getUser();
    const { data: profile } = user
      ? await db.from('profiles').select('name,role').eq('id', user.id).single()
      : { data: null };
    return NextResponse.json({
      user: user ? { id: user.id, email: user.email, ...profile } : null,
      demo: isDemo(),
      configured: true,
    });
  } catch {
    return NextResponse.json(
      {
        user: null,
        demo: isDemo(),
        configured: true,
        error: 'Unable to connect to authentication.',
      },
      { status: 503 },
    );
  }
}
