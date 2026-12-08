import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cloudConfigured } from '@/lib/security/config';
export async function supabaseServer() {
  if (!cloudConfigured()) throw new Error('Cloud services are not configured. Use the local demo.');
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (values) => {
          try {
            values.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            /* Server components cannot write cookies. Route handlers refresh them. */
          }
        },
      },
    },
  );
}
