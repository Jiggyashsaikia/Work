'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  MessageSquareText,
  Download,
  Save,
  Trash2,
  Share2,
  Check,
  Undo2,
  Plus,
  FileText,
  Users,
  Clock3,
} from 'lucide-react';
import type { Project, Requirement } from '@/types';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { readiness, exportBrief, status } from '@/lib/engine';
import { matchFreelancers } from '@/lib/matching';
import { FreelancerCard } from '@/components/freelancers/freelancer-card';
import { useSemanticMatches } from '@/hooks/use-semantic-matches';
import { Score } from '@/components/dashboard/project-list';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
export function RequirementsWorkspace({ initial }: { initial: Project }) {
  const [project, setProject] = useState(initial),
    [tab, setTab] = useState('Requirements'),
    [filter, setFilter] = useState('All'),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false),
    [dirty, setDirty] = useState(false);
  const { save, remove, people, user, demo } = useWorkspace(),
    router = useRouter();
  const score = readiness(project.requirements),
    open = project.requirements.filter((r) => !r.resolved).length,
    semantic = useSemanticMatches(project.id, Boolean(user) && !demo && !dirty),
    matches = matchFreelancers(project, people, semantic);
  const editable =
    !demo ||
    user?.role === 'admin' ||
    ((!user || user.role === 'client') &&
      (!project.ownerId || project.ownerId === (user?.id ?? 'demo-guest')));
  function update(partial: Partial<Project>) {
    if (!editable) return;
    setProject((p) => ({ ...p, ...partial, approved: false }));
    setDirty(true);
  }
  function changeRequirement(id: string, partial: Partial<Requirement>) {
    update({
      requirements: project.requirements.map((r) => (r.id === id ? { ...r, ...partial } : r)),
    });
  }
  async function persist(approval = false) {
    if (!editable || busy) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const p = {
        ...project,
        approved: approval || project.approved,
        updatedAt: now,
        activity: [
          {
            id: crypto.randomUUID(),
            text: approval ? 'Brief approved by project owner' : `Brief saved · ${score}% ready`,
            at: now,
          },
          ...project.activity,
        ].slice(0, 100),
      };
      await save(p);
      setProject(p);
      setDirty(false);
      toast.success(approval ? 'Brief approved' : 'Project saved');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const blob = new Blob([exportBrief(project)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brief.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Brief exported');
  }
  async function share() {
    try {
      if (!user) {
        toast.info(
          'Sign in to create a public read-only link. You can export the brief as a guest.',
        );
        return;
      }
      if (dirty) {
        toast.error('Save your changes before sharing.');
        return;
      }
      const result = await api<{ url: string }>('/api/shares', 'POST', { project_id: project.id });
      await navigator.clipboard.writeText(result.url);
      toast.success(
        demo
          ? 'Browser-only read-only link copied. Works only with the current browser demo data.'
          : 'Public read-only link copied. Anyone with the link can view this brief.',
      );
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading project-heading">
        <div>
          <Link href="/projects" className="eyebrow text-link">
            PROJECTS / PROJECT WORKSPACE
          </Link>
          <h1>{project.title}</h1>
          <p>
            {project.type} <span className="separator">·</span>{' '}
            {dirty ? 'Unsaved changes' : `Saved ${new Date(project.updatedAt).toLocaleString()}`}
          </p>
        </div>
        <div className="actions">
          <Button variant="outline" onClick={download}>
            <Download size={16} />
            Export brief
          </Button>
          <Button disabled={!editable || busy || !dirty} onClick={() => void persist()}>
            <Save size={16} />
            {busy ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>
      {!editable && (
        <div className="demo-banner">
          Invited freelancer view - The client owns editing and approval.
        </div>
      )}
      <div className="workspace-summary panel">
        <Score value={score} />
        <div>
          <strong>{status(project)}</strong>
          <p>
            {open
              ? `${open} ${open === 1 ? 'requirement needs' : 'requirements need'} your input before development can begin.`
              : 'Every requirement is resolved. Review your brief and approve it when you’re ready.'}
          </p>
        </div>
        <div className="summary-progress">
          <div>
            <span>PROJECT READINESS</span>
            <strong>{score}%</strong>
          </div>
          <div className="progress-track">
            <i style={{ width: `${score}%` }} />
          </div>
        </div>
      </div>
      <div className="workspace-tabs" role="tablist" aria-label="Project sections">
        {[
          { name: 'Requirements', icon: FileText },
          { name: 'Freelancer matches', icon: Users },
          { name: 'History & sharing', icon: Clock3 },
        ].map((t) => (
          <button
            role="tab"
            aria-selected={tab === t.name}
            key={t.name}
            onClick={() => setTab(t.name)}
            className={tab === t.name ? 'selected' : ''}
          >
            <t.icon size={16} />
            {t.name}
            {t.name === 'Requirements' && <span>{project.requirements.length}</span>}
          </button>
        ))}
      </div>
      {tab === 'Requirements' && (
        <div className="requirements-grid">
          <section>
            <div className="section-header">
              <div>
                <h2>A clearer picture, one decision at a time</h2>
                <p>
                  Review extracted details. Resolve questions with specific, testable decisions.
                </p>
              </div>
              <select
                aria-label="Filter requirements"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option>All</option>
                <option>Unresolved</option>
                <option>Resolved</option>
              </select>
            </div>
            <div className="requirements-list">
              {project.requirements
                .filter(
                  (r) => filter === 'All' || (filter === 'Resolved' ? r.resolved : !r.resolved),
                )
                .map((r) => (
                  <article
                    key={r.id}
                    className={`requirement-card ${r.resolved ? 'resolved' : ''}`}
                  >
                    <div className="requirement-top">
                      <span className={`requirement-status ${r.resolved ? 'done' : ''}`}>
                        {r.resolved ? <CheckCircle2 size={18} /> : <MessageSquareText size={18} />}
                      </span>
                      <span className="eyebrow">{r.category}</span>
                      <label className="sr-only" htmlFor={`priority-${r.id}`}>
                        Priority for {r.category}
                      </label>
                      <select
                        disabled={!editable}
                        id={`priority-${r.id}`}
                        value={r.priority}
                        onChange={(e) =>
                          changeRequirement(r.id, {
                            priority: e.target.value as Requirement['priority'],
                          })
                        }
                      >
                        <option value="must">Must have</option>
                        <option value="should">Should have</option>
                        <option value="could">Could have</option>
                      </select>
                    </div>
                    {r.issue && (
                      <p className="muted">Extraction: {r.issue} - Review before approval</p>
                    )}
                    {r.sourceText && (
                      <details>
                        <summary>Source reference</summary>
                        <p>{r.sourceText}</p>
                      </details>
                    )}
                    <label className="requirement-text">
                      <span className="sr-only">{r.category} requirement</span>
                      <textarea
                        aria-label={`${r.category} requirement`}
                        readOnly={!editable}
                        value={r.text}
                        maxLength={2000}
                        rows={2}
                        onChange={(e) =>
                          changeRequirement(r.id, { text: e.target.value, resolved: false })
                        }
                      />
                    </label>
                    {(!r.resolved || r.answer) && (
                      <label className="answer-label">
                        {r.resolved ? 'Your decision' : 'Clarify this requirement'}
                        <textarea
                          maxLength={2000}
                          placeholder="Add a specific decision or acceptance criterion…"
                          readOnly={!editable}
                          value={r.answer}
                          rows={2}
                          onChange={(e) =>
                            changeRequirement(r.id, { answer: e.target.value, resolved: false })
                          }
                        />
                      </label>
                    )}
                    <div className="requirement-footer">
                      <span>{r.resolved ? 'Ready for the brief' : 'A decision is needed'}</span>
                      <Button
                        variant={r.resolved ? 'ghost' : 'outline'}
                        size="sm"
                        disabled={!editable || (!r.resolved && r.answer.trim().length < 5)}
                        onClick={() => changeRequirement(r.id, { resolved: !r.resolved })}
                      >
                        {r.resolved ? <Undo2 size={13} /> : <Check size={13} />}{' '}
                        {r.resolved ? 'Reopen' : 'Mark resolved'}
                      </Button>
                    </div>
                  </article>
                ))}
            </div>
            <Button
              variant="outline"
              disabled={!editable}
              onClick={() =>
                update({
                  requirements: [
                    ...project.requirements,
                    {
                      id: crypto.randomUUID(),
                      category: 'Features',
                      text: 'Describe an additional requirement.',
                      answer: '',
                      resolved: false,
                      priority: 'should',
                    },
                  ],
                })
              }
            >
              <Plus size={15} />
              Add requirement
            </Button>
          </section>
          <aside className="brief-sidebar">
            <div className="panel">
              <h3>Original request</h3>
              <p className="original-request">{project.description}</p>
            </div>
            <div className="panel">
              <h3>What does ready mean?</h3>
              <details>
                <summary>Structured brief preview</summary>
                <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12 }}>
                  {exportBrief(project)}
                </pre>
              </details>
              <p>
                Each requirement has a priority. Must-have items carry more weight in the readiness
                score.
              </p>
              <p>
                Resolve missing details, check assumptions, and agree on measurable outcomes before
                approving.
              </p>
              <Button
                variant="outline"
                disabled={!editable || score !== 100 || busy || project.approved}
                onClick={() => void persist(true)}
              >
                <CheckCircle2 size={15} />
                {project.approved ? 'Brief approved' : 'Approve brief'}
              </Button>
            </div>
          </aside>
        </div>
      )}
      {tab === 'Freelancer matches' && (
        <>
          <div className="section-header">
            <div>
              <h2>Experience that fits your brief</h2>
              <p>
                Portfolio overlap, relevant skills, budget, category and availability. Scores are
                guidance, not guarantees.
              </p>
            </div>
            <Link href={`/freelancers?project=${project.id}`} className="text-link">
              Explore all talent
            </Link>
          </div>
          <div className="freelancer-grid">
            {matches.map((m) => (
              <FreelancerCard
                key={m.freelancer.id}
                freelancer={m.freelancer}
                project={project}
                semantic={semantic}
              />
            ))}
          </div>
          {!matches.length && (
            <div className="empty-state">
              <Users size={30} />
              <h3>No published profiles yet</h3>
              <p>Freelancers will appear here when they publish a profile.</p>
            </div>
          )}
        </>
      )}
      {tab === 'History & sharing' && (
        <div className="requirements-grid">
          <section className="panel padded">
            <h2>Project history</h2>
            {project.activity.map((a) => (
              <div className="history-row" key={a.id}>
                <Clock3 size={16} />
                <div>
                  <strong>{a.text}</strong>
                  <small>{new Date(a.at).toLocaleString()}</small>
                </div>
              </div>
            ))}
          </section>
          <aside className="brief-sidebar">
            <div className="panel">
              <h3>Share your brief</h3>
              <p>
                Demo links are read-only and work only in this browser. Export a Markdown brief to
                share across devices. Cloud mode supports public links.
              </p>
              <Button disabled={!editable} variant="outline" onClick={() => void share()}>
                <Share2 size={15} />
                Copy public link
              </Button>
              {user && (
                <Button
                  variant="ghost"
                  disabled={!editable}
                  onClick={async () => {
                    try {
                      await api('/api/shares', 'DELETE', { project_id: project.id });
                      toast.success('Public link revoked');
                    } catch (e) {
                      toast.error((e as Error).message);
                    }
                  }}
                >
                  Revoke public link
                </Button>
              )}
            </div>
            <div className="panel danger-zone">
              <h3>Delete project</h3>
              <p>Permanently remove this project and its history.</p>
              <Button disabled={!editable} variant="destructive" onClick={() => setDeleting(true)}>
                <Trash2 size={15} />
                Delete project
              </Button>
            </div>
          </aside>
        </div>
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete this project?"
        description="This permanently removes your brief and project history. This action cannot be undone."
        onConfirm={() => {
          void remove(project.id)
            .then(() => {
              toast.success('Project deleted');
              router.push('/projects');
            })
            .catch((e) => toast.error(e.message));
        }}
      />
    </>
  );
}
