'use client';
import Link from 'next/link';
import {
  FolderKanban,
  Plus,
  Search,
  CheckCircle2,
  Clock3,
  FileText,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { useWorkspace } from '@/hooks/use-workspace';
import { readiness, status } from '@/lib/engine';
import { Button } from '@/components/ui/button';
export function Score({ value }: { value: number }) {
  return (
    <div className={`score ${value === 100 ? 'complete' : ''}`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" />
        <circle cx="18" cy="18" r="15" strokeDasharray={`${value * 0.942} 94.2`} />
      </svg>
      <span>{value}%</span>
    </div>
  );
}
export function ProjectList({ limit }: { limit?: number }) {
  const { projects, loading } = useWorkspace(),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('All projects');
  const filtered = projects
    .filter(
      (p) =>
        p.title.toLowerCase().includes(search.toLowerCase()) &&
        (filter === 'All projects' || status(p) === filter),
    )
    .slice(0, limit);
  return (
    <section className="panel project-panel">
      <div className="section-header">
        <div>
          <h2>
            {limit ? 'Recent projects' : 'Your projects'}{' '}
            <span className="count">{projects.length}</span>
          </h2>
          {limit && <p>Pick up where you left off.</p>}
        </div>
        {limit && (
          <Link className="text-link muted" href="/projects">
            View all projects
          </Link>
        )}
      </div>
      <div className="table-toolbar">
        <div className="search-field">
          <Search size={16} />
          <input
            aria-label="Search projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
          />
        </div>
        <label className="filter-field">
          <SlidersHorizontal size={15} />
          <select
            aria-label="Filter projects"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {[
              'All projects',
              'Draft',
              'Needs clarification',
              'Development ready',
              'Invitation pending',
              'Developer engaged',
            ].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
      </div>
      {loading ? (
        <div className="loading-stack">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : filtered.length ? (
        <div className="project-table">
          <div className="table-head">
            <span>PROJECT</span>
            <span>STATUS</span>
            <span>READINESS</span>
            <span>UPDATED</span>
          </div>
          {filtered.map((p) => {
            const s = status(p),
              unresolved = p.requirements.filter((r) => !r.resolved).length;
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="project-row">
                <div className="project-name">
                  <span className="project-icon">
                    <FolderKanban size={19} />
                  </span>
                  <div>
                    <strong>{p.title}</strong>
                    <small>
                      {p.type} · {unresolved} unresolved{' '}
                      {unresolved === 1 ? 'requirement' : 'requirements'}
                    </small>
                  </div>
                </div>
                <span
                  className={`badge ${s === 'Development ready' || s === 'Developer engaged' ? 'badge-green' : s === 'Draft' ? '' : 'badge-amber'}`}
                >
                  {s === 'Development ready' || s === 'Developer engaged' ? (
                    <CheckCircle2 size={12} />
                  ) : s === 'Draft' ? (
                    <FileText size={12} />
                  ) : (
                    <Clock3 size={12} />
                  )}{' '}
                  {s}
                </span>
                <Score value={readiness(p.requirements)} />
                <span className="date-cell">
                  {new Date(p.updatedAt).toLocaleDateString('en-GB', {
                    month: 'short',
                    day: 'numeric',
                    timeZone: 'UTC',
                  })}
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <FolderKanban size={32} />
          <h3>
            {search || filter !== 'All projects'
              ? 'No matching projects'
              : 'A clear brief starts here'}
          </h3>
          <p>
            {search
              ? 'Try another search.'
              : 'Turn your next idea into a development-ready project.'}
          </p>
          <Button asChild>
            <Link href="/projects/new">
              <Plus size={16} />
              New project
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
