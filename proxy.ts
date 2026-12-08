import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { cloudConfigured, isDemo } from '@/lib/security/config';
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (!cloudConfigured()) return res;
  const db = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (values) => {
          values.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          values.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    },
  );
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user && !isDemo() && ['/settings', '/activity'].includes(req.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL('/auth', req.url));
    res.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return res;
}
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
