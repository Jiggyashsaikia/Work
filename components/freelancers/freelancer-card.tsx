'use client';
import { useState } from 'react';
import { MapPin, Check, BriefcaseBusiness, ExternalLink } from 'lucide-react';
import type { Freelancer, Project } from '@/types';
import { matchFreelancers } from '@/lib/matching';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
export function FreelancerCard({
  freelancer: f,
  project,
  compact = false,
  semantic = {},
}: {
  freelancer: Freelancer;
  project?: Project;
  compact?: boolean;
  semantic?: Record<string, number>;
}) {
  const [expanded, setExpanded] = useState(false),
    [inviting, setInviting] = useState(false),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const { user, demo, refresh } = useWorkspace();
  const match = project ? matchFreelancers(project, [f], semantic)[0] : null;
  async function invite() {
    if (!user) {
      toast.error('Sign in as a client to send invitations.');
      return;
    }
    if (!project) {
      toast.error('Select a project first.');
      return;
    }
    if (!demo && f.id.startsWith('demo-')) {
      toast.info(
        'This is a sample profile. Invitations are available for published cloud profiles.',
      );
      return;
    }
    setBusy(true);
    try {
      await api('/api/invitations', 'POST', {
        project_id: project.id,
        freelancer_id: f.id,
        message,
      });
      await refresh();
      toast.success('Project invitation sent');
      setInviting(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className={`freelancer-card ${compact ? 'compact' : ''}`}>
      <div className="freelancer-top">
        <span className={`person-avatar avatar-${f.name.length % 4}`}>
          {f.name
            .split(' ')
            .map((n) => n[0])
            .slice(0, 2)
            .join('')}
        </span>
        <div>
          <h3>{f.name}</h3>
          <p>{f.headline}</p>
        </div>
        {match && (
          <span className="match-score">
            {match.score}%<small>match</small>
          </span>
        )}
      </div>
      <div className="freelancer-meta">
        <span>
          <MapPin size={13} />
          {f.location}
        </span>
        <span>
          ${f.rate}
          <small>/hr</small>
        </span>
      </div>
      <div className="tags">
        {f.skills.slice(0, compact ? 3 : 5).map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      {!compact && (
        <>
          <p className="bio">{f.bio}</p>
          {match && (
            <div className="match-reasons">
              <span className="eyebrow">WHY THIS MATCH</span>
              {match.reasons.map((r) => (
                <p key={r}>
                  <Check size={14} />
                  {r}
                </p>
              ))}
            </div>
          )}
        </>
      )}
      <div className="freelancer-bottom">
        <span className={`availability ${f.available ? 'available' : ''}`}>
          <i />
          {f.available ? 'Available for work' : 'Currently booked'}
        </span>
        <button className="text-link" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Hide profile' : 'View profile'}
        </button>
      </div>
      {expanded && (
        <div className="portfolio">
          <h4>
            <BriefcaseBusiness size={16} />
            Demonstrated experience
          </h4>
          {f.portfolio.map((p, i) => (
            <div key={i}>
              <strong>{p.title}</strong>
              <p>{p.description}</p>
              {p.url && (
                <a className="text-link" href={p.url} target="_blank" rel="noopener noreferrer">
                  Visit project <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
          {!f.portfolio.length && <p>No portfolio projects published yet.</p>}
          {project && (!user || user.role === 'client') && (
            <Button
              variant="outline"
              disabled={demo && (!project.approved || user?.role !== 'client')}
              title={demo && !project.approved ? 'Approve this brief before inviting' : undefined}
              onClick={() => {
                setInviting(!inviting);
                setMessage(
                  `Hi ${f.name.split(' ')[0]}, I would like to discuss ${project.title}. Your experience looks relevant to our requirements.`,
                );
              }}
            >
              Invite to project
            </Button>
          )}
        </div>
      )}
      {inviting && (
        <div className="invite-form">
          <label>
            Invitation message
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
            />
          </label>
          <Button disabled={busy || message.length < 10} onClick={() => void invite()}>
            {busy ? 'Sending…' : 'Send invitation'}
          </Button>
        </div>
      )}
    </article>
  );
}
