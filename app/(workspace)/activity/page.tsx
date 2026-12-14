'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
type Invitation = {
  id: string;
  project_id: string;
  message: string;
  status: string;
  created_at: string;
  freelancer_id: string;
  client_id: string;
};
export default function Activity() {
  const { projects, user, refresh } = useWorkspace(),
    [invitations, setInvitations] = useState<Invitation[]>([]);
  useEffect(() => {
    if (user)
      void api<Invitation[]>('/api/invitations')
        .then(setInvitations)
        .catch((e) => toast.error(e.message));
  }, [user]);
  const visibleInvitations = invitations.filter(
    (i) =>
      user && (user.role === 'admin' || i.client_id === user.id || i.freelancer_id === user.id),
  );
  const events = projects
    .flatMap((p) => p.activity.map((a) => ({ ...a, title: p.title, pid: p.id })))
    .sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR PROJECT TRAIL</div>
          <h1>Activity & invitations</h1>
          <p>Decisions, updates, and new conversations.</p>
        </div>
      </div>
      <div className="requirements-grid">
        <section className="panel padded">
          <h2>Project activity</h2>
          {events.map((a) => (
            <Link className="history-row" href={`/projects/${a.pid}`} key={a.id}>
              <div>
                <strong>{a.text}</strong>
                <p>{a.title}</p>
                <small>{new Date(a.at).toLocaleString()}</small>
              </div>
            </Link>
          ))}
          {!events.length && <p>No project activity yet.</p>}
        </section>
        <section className="panel padded">
          <h2>Invitations</h2>
          {visibleInvitations.map((i) => (
            <div className="invitation" key={i.id}>
              <span className="badge">{i.status}</span>
              <Link href={`/projects/${i.project_id}`}>
                {projects.find((p) => p.id === i.project_id)?.title || 'Project invitation'}
              </Link>
              <p>{i.message}</p>
              <small>{new Date(i.created_at).toLocaleString()}</small>
              {user?.id === i.freelancer_id && i.status === 'pending' && (
                <div className="actions">
                  {(['accepted', 'declined'] as const).map((status) => (
                    <Button
                      size="sm"
                      variant="outline"
                      key={status}
                      onClick={async () => {
                        try {
                          await api('/api/invitations', 'PATCH', { id: i.id, status });
                          await refresh();
                          setInvitations((items) =>
                            items.map((x) => (x.id === i.id ? { ...x, status } : x)),
                          );
                          toast.success(`Invitation ${status}`);
                        } catch (e) {
                          toast.error((e as Error).message);
                        }
                      }}
                    >
                      {status === 'accepted' ? 'Accept' : 'Decline'}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {!visibleInvitations.length && (
            <p className="muted">
              {user
                ? 'No invitations yet.'
                : 'Sign in to send and receive cloud project invitations.'}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
