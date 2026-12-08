import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
export default async function Onboarding() {
  try {
    const db = await supabaseServer();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) redirect('/auth');
  } catch {
    redirect('/auth');
  }
  redirect('/settings?onboarding=true');
}
