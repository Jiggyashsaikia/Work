import { isDemo } from '@/lib/security/config';
import { DemoAdmin } from '@/components/demo-admin';
import { redirect } from 'next/navigation';
import { identity } from '@/lib/security/api';
export const dynamic = 'force-dynamic';
export default async function Admin() {
  if (isDemo()) return <DemoAdmin />;
  let session;
  try {
    session = await identity();
  } catch {
    redirect('/auth');
  }
  if (session.profile?.role !== 'admin') redirect('/dashboard');
  const { data: profiles } = await session.db.from('profiles').select('id,name,role,created_at');
  const { data: projects } = await session.db.from('projects').select('id,updated_at');
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ADMINISTRATOR</div>
          <h1>Platform overview</h1>
          <p>Server-authorized platform administration.</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <p>Accounts</p>
          <strong>{profiles?.length || 0}</strong>
        </div>
        <div className="stat-card">
          <p>Projects</p>
          <strong>{projects?.length || 0}</strong>
        </div>
      </div>
      <div className="panel padded">
        <h2>Registered accounts</h2>
        {profiles?.map((p) => (
          <div className="history-row" key={p.id}>
            <div>
              <strong>{p.name}</strong>
              <small>
                {p.role} · {new Date(p.created_at).toLocaleDateString()}
              </small>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
