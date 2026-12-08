import { Suspense } from 'react';
import { Logo } from '@/components/shell';
import { AuthForm } from '@/components/auth-form';
export default function Auth() {
  return (
    <main className="auth-page" id="main-content">
      <aside className="auth-story">
        <Logo />
        <div>
          <span className="eyebrow">CLARITY BEFORE CODE</span>
          <h1>
            Less back-and-forth.
            <br />
            More moving forward<span className="accent">.</span>
          </h1>
          <p>
            One place for your idea, your requirements, and the people who can bring them to life.
          </p>
        </div>
        <small>From idea to requirements to the right developer.</small>
      </aside>
      <div className="auth-form-wrap">
        <Suspense fallback={<p>Loading sign in…</p>}>
          <AuthForm />
        </Suspense>
      </div>
    </main>
  );
}
