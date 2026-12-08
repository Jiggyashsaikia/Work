import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { createProject, analyze } from '@/lib/engine';
const configured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  process.env.TEST_USER_EMAIL &&
  process.env.TEST_USER_PASSWORD &&
  process.env.TEST_OTHER_EMAIL &&
  process.env.TEST_OTHER_PASSWORD,
);
describe.skipIf(!configured)('Supabase authenticated persistence and authorization', () => {
  it('isolates projects, rejects role escalation, and supports owner CRUD', async () => {
    const make = () =>
      createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false } },
      );
    const a = make(),
      b = make(),
      guest = make();
    const loginA = await a.auth.signInWithPassword({
        email: process.env.TEST_USER_EMAIL!,
        password: process.env.TEST_USER_PASSWORD!,
      }),
      loginB = await b.auth.signInWithPassword({
        email: process.env.TEST_OTHER_EMAIL!,
        password: process.env.TEST_OTHER_PASSWORD!,
      });
    expect(loginA.error).toBeNull();
    expect(loginB.error).toBeNull();
    expect(loginA.data.user?.id).not.toBe(loginB.data.user?.id);
    const id = loginA.data.user!.id,
      p = createProject(
        'Integration test',
        'Other',
        'A test request for a web app with users.',
        analyze('A test request for a web app with users.'),
      );
    try {
      const inserted = await a.from('projects').insert({ id: p.id, owner_id: id, document: p });
      expect(inserted.error).toBeNull();
      expect((await a.from('projects').select('id').eq('id', p.id)).data).toHaveLength(1);
      expect((await b.from('projects').select('id').eq('id', p.id)).data).toHaveLength(0);
      expect((await guest.from('projects').select('id').eq('id', p.id)).error).not.toBeNull();
      expect(
        (
          await b
            .from('projects')
            .update({ document: { ...p, title: 'Hijacked' } })
            .eq('id', p.id)
            .select()
        ).data,
      ).toHaveLength(0);
      expect(
        (await a.from('profiles').update({ role: 'admin' }).eq('id', id)).error,
      ).not.toBeNull();
      expect(
        (
          await a
            .from('projects')
            .update({ document: { ...p, title: 'Owner updated' } })
            .eq('id', p.id)
        ).error,
      ).toBeNull();
    } finally {
      await a.from('projects').delete().eq('id', p.id);
      await a.auth.signOut();
      await b.auth.signOut();
    }
  }, 30000);
});
