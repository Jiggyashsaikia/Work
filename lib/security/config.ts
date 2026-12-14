export const cloudConfigured = () =>
  !isDemo() &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const isDemo = () => process.env.DEMO_MODE !== 'false';
