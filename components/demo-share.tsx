'use client';
import { useEffect, useState } from 'react';
import { readDemo, DEMO_EVENT, DEMO_KEY } from '@/lib/demo/store';
import { exportBrief } from '@/lib/engine';
import { Logo } from '@/components/shell';
import type { Project } from '@/types';
export function DemoShare({ token }: { token: string }) {
  const [project, setProject] = useState<Project | null>(),
    [error, setError] = useState('');
  useEffect(() => {
    const load = () => {
      try {
        const s = readDemo();
        setProject(s.projects.find((p) => p.id === s.shares[token]) ?? null);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    const storage = (e: StorageEvent) => {
      if (e.key === DEMO_KEY) load();
    };
    load();
    window.addEventListener(DEMO_EVENT, load);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener(DEMO_EVENT, load);
      window.removeEventListener('storage', storage);
    };
  }, [token]);
  return (
    <main className="shared-brief" id="main-content">
      <Logo />
      <p className="share-info">Browser-only demo link. This does not share data across devices.</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : project === undefined ? (
        <p>Loading...</p>
      ) : project ? (
        <>
          <h1>{project.title}</h1>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {exportBrief(project)}
          </pre>
        </>
      ) : (
        <h1>Demo link unavailable or revoked</h1>
      )}
    </main>
  );
}
