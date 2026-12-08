import { createClient } from '@supabase/supabase-js';
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
if (!url || !key) throw new Error('Set Supabase URL and service role key in .env.local.');
const db = createClient(url, key, { auth: { persistSession: false } });
// Idempotent seed: creates an unconfirmed sample freelancer, never a shared login.
const email = 'sample-freelancer@briefready.invalid';
const list = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (list.error) throw list.error;
let user = list.data.users.find((u) => u.email === email);
if (!user) {
  const result = await db.auth.admin.createUser({
    email,
    email_confirm: false,
    user_metadata: { name: 'Sample developer', role: 'freelancer' },
  });
  if (result.error) throw result.error;
  user = result.data.user;
}
const profile = {
  id: user.id,
  name: 'Sample developer (demo)',
  headline: 'Illustrative full-stack portfolio',
  bio: 'Seed data only. This is not a real freelancer.',
  skills: ['Next.js', 'Stripe', 'Supabase'],
  rate: 75,
  location: 'Sample data',
  available: true,
  published: true,
  portfolio: [
    {
      title: 'Sample studio portal',
      description:
        'Illustrative client portal with project tracking, file uploads, admin dashboard and Stripe invoices.',
      skills: ['Next.js', 'Stripe', 'Supabase'],
      url: '',
    },
  ],
};
const { error } = await db
  .from('freelancers')
  .upsert({ id: user.id, document: profile, published: true });
if (error) throw error;
console.log('Seeded one clearly labeled illustrative profile. Delete it before public launch.');
