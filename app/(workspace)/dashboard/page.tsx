'use client';
import Link from 'next/link';
import {
  Plus,
  FolderKanban,
  FileText,
  MessageSquareText,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  Clock3,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useWorkspace } from '@/hooks/use-workspace';
import { status, readiness } from '@/lib/engine';
import { matchFreelancers } from '@/lib/matching';
import { useSemanticMatches } from '@/hooks/use-semantic-matches';
import { ProjectList } from '@/components/dashboard/project-list';
import { FreelancerCard } from '@/components/freelancers/freelancer-card';
import { Button } from '@/components/ui/button';
export default function Dashboard() {
  const { projects, people, user, demo } = useWorkspace();
  const stats = [
    {
      label: 'Total projects',
      value: projects.length,
      icon: FolderKanban,
      note: 'All your ideas, in one place',
    },
    {
      label: 'Draft projects',
      value: projects.filter((p) => status(p) === 'Draft').length,
      icon: FileText,
      note: 'Ready for a little more detail',
    },
    {
      label: 'Needs clarification',
      value: projects.filter((p) => status(p) === 'Needs clarification').length,
      icon: MessageSquareText,
      note: 'A few questions to work through',
    },
    {
      label: 'Development ready',
      value: projects.filter((p) => readiness(p.requirements) === 100).length,
      icon: CheckCircle2,
      note: 'Clear scope. Ready to build.',
    },
  ];
  const recent = projects[0],
    semantic = useSemanticMatches(recent?.id, Boolean(user) && !demo),
    matches = recent ? matchFreelancers(recent, people, semantic).slice(0, 3) : [];
  const activity = projects
    .flatMap((p) => p.activity.map((a) => ({ ...a, title: p.title, projectId: p.id })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4);
  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="page-heading">
          <div>
            <div className="eyebrow">YOUR WORKSPACE, AT A GLANCE</div>
            <h1>
              Let’s build something great<span className="accent">.</span>
            </h1>
            <p>Bring clarity to your ideas. Find the right people to make them happen.</p>
          </div>
          <Button asChild>
            <Link href="/projects/new">
              <Plus size={16} />
              New project
            </Link>
          </Button>
        </div>
        {demo && (
          <div className="demo-banner">
            <span className="demo-icon">
              <Sparkles size={17} />
            </span>
            <div>
              <strong>A little clarity goes a long way.</strong>
              <span>
                {' '}
                You’re exploring a demo workspace. Sample project and freelancer data are clearly
                labeled; your changes save locally.
              </span>
            </div>
            <Link href="/auth" className="text-link">
              Create an account <ChevronRight size={15} />
            </Link>
          </div>
        )}
        <div className="stats-grid">
          {stats.map((s) => (
            <div className="stat-card" key={s.label}>
              <div>
                <span>{s.label}</span>
                <s.icon size={17} />
              </div>
              <strong>{s.value.toString().padStart(2, '0')}</strong>
              <small>{s.note}</small>
            </div>
          ))}
        </div>
        <ProjectList limit={4} />
        <div className="dashboard-bottom">
          <section>
            <div className="section-header">
              <div>
                <h2>People who fit your project</h2>
                <p>
                  {recent
                    ? `Experience-based matches for ${recent.title}`
                    : 'Create a project to discover relevant experience.'}
                </p>
              </div>
              <Link className="text-link muted" href="/freelancers">
                Explore talent <ChevronRight size={14} />
              </Link>
            </div>
            {matches.length ? (
              <div className="talent-grid">
                {matches.map((m) => (
                  <FreelancerCard
                    key={m.freelancer.id}
                    freelancer={m.freelancer}
                    project={recent}
                    semantic={semantic}
                    compact
                  />
                ))}
              </div>
            ) : (
              <div className="panel empty-state">
                <Sparkles size={26} />
                <p>Your matches will appear here.</p>
              </div>
            )}
            <p className="data-note">
              {demo
                ? 'Illustrative freelancer profiles. Match scores are calculated from portfolio and brief overlap.'
                : 'Match scores reflect portfolio overlap, skills and availability.'}
            </p>
          </section>
          <section className="activity-panel">
            <div className="section-header">
              <h2>Recent activity</h2>
              <Clock3 size={16} />
            </div>
            {activity.length ? (
              activity.map((a, i) => (
                <Link className="activity-item" key={a.id} href={`/projects/${a.projectId}`}>
                  <div className="activity-marker">
                    <span />
                    {i < activity.length - 1 && <i />}
                  </div>
                  <div>
                    <p>{a.text}</p>
                    <strong>{a.title}</strong>
                    <small>
                      {new Date(a.at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        timeZone: 'UTC',
                      })}
                    </small>
                  </div>
                </Link>
              ))
            ) : (
              <p className="muted">No activity yet.</p>
            )}
          </section>
        </div>
        <div className="bottom-tip">
          <span className="tip-icon">
            <FileText size={19} />
          </span>
          <div>
            <strong>Better briefs. Better outcomes.</strong>
            <p>The more you clarify now, the smoother your project will run later.</p>
          </div>
          <Link className="text-link" href="/projects/new">
            Turn an idea into a brief <Plus size={15} />
          </Link>
        </div>
      </motion.div>
    </>
  );
}
