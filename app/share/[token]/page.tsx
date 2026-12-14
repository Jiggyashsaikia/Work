import { isDemo } from '@/lib/security/config';
import { DemoShare } from '@/components/demo-share';
import { notFound } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { projectSchema } from '@/schemas';
import { readiness } from '@/lib/engine';
import { Logo } from '@/components/shell';
export const dynamic = 'force-dynamic';
export default async function Share({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();
  if (isDemo()) return <DemoShare token={token} />;
  let document;
  try {
    const db = await supabaseServer();
    const { data, error } = await db.rpc('read_shared_project', { token });
    if (error || !data) notFound();
    document = projectSchema.parse(data);
  } catch {
    notFound();
  }
  return (
    <main id="main-content" className="shared-brief">
      <div className="share-header">
        <Logo />
        <span className="badge">Read-only shared brief</span>
      </div>
      <p className="share-info">This brief was shared publicly by its owner.</p>
      <h1>{document.title}</h1>
      <p>
        {document.type} · {readiness(document.requirements)}% ready ·{' '}
        {document.approved ? 'Approved by owner' : 'Approval pending'}
      </p>
      <h2>Original request</h2>
      <p className="original-request">{document.description}</p>
      <h2>Requirements & decisions</h2>
      {document.requirements.map((r) => (
        <article key={r.id}>
          <span className="eyebrow">
            {r.category} · {r.priority}
          </span>
          <p>{r.text}</p>
          {r.answer && (
            <p>
              <strong>Decision:</strong> {r.answer}
            </p>
          )}
          <span className={`badge ${r.resolved ? 'badge-green' : 'badge-amber'}`}>
            {r.resolved ? 'Resolved' : 'Needs clarification'}
          </span>
        </article>
      ))}
    </main>
  );
}
