'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { Button } from '@/components/ui/button';
import { demoAccounts } from '@/lib/demo/store';
import { toast } from 'sonner';
export function AuthForm() {
  const params = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') || 'login'),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [name, setName] = useState(''),
    [role, setRole] = useState(params.get('role') === 'freelancer' ? 'freelancer' : 'client'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(params.get('error') || ''),
    [message, setMessage] = useState('');
  const [accountId, setAccountId] = useState('demo-client');
  const { configured, demo, loading, refresh } = useWorkspace(),
    router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await api<{ message: string }>('/api/auth', 'POST', {
        action: mode,
        email: email || undefined,
        password: password || undefined,
        name: name || undefined,
        role,
      });
      setMessage(result.message);
      if (mode === 'login' || mode === 'password') {
        await refresh();
        toast.success(result.message);
        router.push('/dashboard');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <p>Loading demo accounts?</p>;
  if (demo)
    return (
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          setError('');
          try {
            await api('/api/auth', 'POST', { action: 'demo-login', accountId });
            await refresh();
            router.push('/dashboard');
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h1>Try a demo account.</h1>
        <p>Fictional identities for the BriefReady hackathon.</p>
        <div className="auth-notice">
          Demonstration only. This is not secure production authentication. All accounts share this
          browser demo data; nothing syncs across devices.
        </div>
        <label>
          Demo account
          <select
            aria-label="Demo account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {demoAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} - {a.specialty}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <div role="alert" className="form-error">
            {error}
          </div>
        )}
        <Button disabled={busy}>{busy ? 'Switching...' : 'Use demo account'}</Button>
        <Link className="text-link" href="/dashboard">
          Explore the local workspace
        </Link>
      </form>
    );
  return (
    <form className="auth-form" onSubmit={submit}>
      <h1>
        {mode === 'register'
          ? 'A clearer way to build.'
          : mode === 'reset'
            ? 'Reset your password'
            : mode === 'password'
              ? 'Choose a new password'
              : 'Welcome back.'}
      </h1>
      <p>
        {mode === 'register'
          ? 'Create your BriefReady account.'
          : mode === 'login'
            ? 'Your next great project is waiting.'
            : 'Use a strong password of at least 10 characters.'}
      </p>
      {!configured && (
        <div className="auth-notice">
          Cloud authentication needs Supabase configuration. You can use the full local project
          workflow now.
          <br />
          <Link className="text-link" href="/dashboard">
            Explore the demo workspace
          </Link>
        </div>
      )}
      {mode === 'register' && (
        <>
          <label>
            Your name
            <input
              required
              value={name}
              minLength={2}
              maxLength={80}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            I’m here as a
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="client">Client — I have a project</option>
              <option value="freelancer">Freelancer — I build projects</option>
            </select>
          </label>
        </>
      )}
      {mode !== 'password' && (
        <label>
          Email address
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
      )}
      {mode !== 'reset' && (
        <label>
          {mode === 'password' ? 'New password' : 'Password'}
          <input
            type="password"
            minLength={10}
            maxLength={128}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
      )}
      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="auth-notice">
          {message}
        </div>
      )}
      <Button disabled={busy || !configured} type="submit">
        {busy
          ? 'Please wait…'
          : mode === 'register'
            ? 'Create account'
            : mode === 'reset'
              ? 'Send reset link'
              : mode === 'password'
                ? 'Update password'
                : 'Sign in'}
      </Button>
      {mode === 'login' && (
        <button
          className="text-link"
          type="button"
          onClick={() => {
            setMode('reset');
            setPassword('');
          }}
        >
          Forgot your password?
        </button>
      )}
      <div className="auth-switch">
        {mode === 'login' ? 'New to BriefReady?' : 'Already have an account?'}{' '}
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
            setMessage('');
          }}
        >
          {mode === 'login' ? 'Create an account' : 'Sign in'}
        </button>
      </div>
    </form>
  );
}
