'use client';
import { useState, useEffect } from 'react';
import { api } from '@/hooks/use-workspace';
export function useSemanticMatches(projectId: string | undefined, enabled: boolean) {
  const [result, setResult] = useState<{ id: string; semantic: Record<string, number> }>();
  useEffect(() => {
    if (!projectId || !enabled) return;
    let active = true;
    void api<{ semantic: Record<string, number> }>(
      `/api/matches?project=${encodeURIComponent(projectId)}`,
    )
      .then((r) => {
        if (active) setResult({ id: projectId, semantic: r.semantic });
      })
      .catch(() => {
        /* Deterministic evidence matching remains available. */
      });
    return () => {
      active = false;
    };
  }, [projectId, enabled]);
  return enabled && result && result.id === projectId ? result.semantic : {};
}
