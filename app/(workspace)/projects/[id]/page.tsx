'use client';
import { use } from 'react';
import Link from 'next/link';
import { useWorkspace } from '@/hooks/use-workspace';
import { RequirementsWorkspace } from '@/components/requirements/workspace';
export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params),
    { projects, loading, user } = useWorkspace();
  if (loading)
    return <div className="skeleton" style={{ height: 400 }} aria-label="Loading project" />;
  const p = projects.find((p) => p.id === id);
  if (!p)
    return (
      <div className="empty-state">
        <h1>Project not found</h1>
        <p>This project may be in another browser or account.</p>
        <Link className="btn btn-primary" href="/projects">
          View projects
        </Link>
      </div>
    );
  return (
    <RequirementsWorkspace key={`${p.id}-${p.updatedAt}-${user?.id || 'guest'}`} initial={p} />
  );
}
