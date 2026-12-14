'use client';
import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSemanticMatches } from '@/hooks/use-semantic-matches';
import { Search, Users } from 'lucide-react';
import { useWorkspace } from '@/hooks/use-workspace';
import { matchFreelancers } from '@/lib/matching';
import { FreelancerCard } from '@/components/freelancers/freelancer-card';
export default function FreelancerPage() {
  return (
    <Suspense fallback={<div className="skeleton" />}>
      <Freelancers />
    </Suspense>
  );
}
function Freelancers() {
  const params = useSearchParams();
  const { projects, people, user, demo } = useWorkspace(),
    [search, setSearch] = useState(''),
    [selected, setSelected] = useState(params.get('project') || ''),
    [available, setAvailable] = useState(false);
  const project = projects.find((p) => p.id === selected) || projects[0];
  const semantic = useSemanticMatches(project?.id, Boolean(user) && !demo);
  const sorted = project
    ? matchFreelancers(project, people, semantic).map((m) => m.freelancer)
    : people;
  const filtered = sorted.filter(
    (f) =>
      (!available || f.available) &&
      `${f.name} ${f.skills.join(' ')} ${f.headline}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">PROVEN EXPERIENCE. RELEVANT CONNECTIONS.</div>
          <h1>
            Find your kind of developer<span className="accent">.</span>
          </h1>
          <p>Discover people who have solved problems like yours.</p>
        </div>
      </div>
      {demo && (
        <div className="demo-banner">
          <Users size={18} />
          <span>
            These are illustrative demo profiles. No real freelancers or verified endorsements are
            represented.
          </span>
        </div>
      )}
      <div className="discovery-toolbar panel">
        <div className="search-field">
          <Search size={17} />
          <input
            aria-label="Search freelancers"
            placeholder="Search by name, skill, or specialty…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label className="project-select">
          Match to
          <select
            aria-label="Match to project"
            value={project?.id || ''}
            onChange={(e) => setSelected(e.target.value)}
          >
            {projects.length ? (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))
            ) : (
              <option value="">No project selected</option>
            )}
          </select>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          Available now
        </label>
      </div>
      <div className="section-header">
        <p>
          {filtered.length} {filtered.length === 1 ? 'developer' : 'developers'} ·{' '}
          {project ? 'Ranked by relevant experience' : 'Published profiles'}
        </p>
        <span className="muted">Evidence-based recommendations.</span>
      </div>
      <div className="freelancer-grid">
        {filtered.map((f) => (
          <FreelancerCard key={f.id} freelancer={f} project={project} semantic={semantic} />
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <Users size={32} />
          <h2>No matching developers</h2>
          <p>Try another skill or turn off the availability filter.</p>
        </div>
      )}
    </>
  );
}
