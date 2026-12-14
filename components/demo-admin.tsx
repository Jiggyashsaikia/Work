'use client';
import { demoAccounts } from '@/lib/demo/store';
import { useWorkspace } from '@/hooks/use-workspace';
import Link from 'next/link';
export function DemoAdmin() {
  const { user, projects, loading } = useWorkspace();
  if (loading) return <p>Loading...</p>;
  if (user?.role !== 'admin')
    return (
      <div className="panel padded">
        <h1>Administrator account required</h1>
        <Link href="/auth">Select the demo administrator</Link>
      </div>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">DEMO ADMINISTRATOR</div>
          <h1>Platform overview</h1>
          <p>Browser demonstration only. These are fictional accounts.</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <p>Accounts</p>
          <strong>{demoAccounts.length}</strong>
        </div>
        <div className="stat-card">
          <p>Projects</p>
          <strong>{projects.length}</strong>
        </div>
      </div>
      <section className="panel padded">
        <h2>Demo accounts</h2>
        {demoAccounts.map((a) => (
          <div className="history-row" key={a.id}>
            <strong>{a.name}</strong>
            <small>{a.role}</small>
          </div>
        ))}
      </section>
    </>
  );
}
