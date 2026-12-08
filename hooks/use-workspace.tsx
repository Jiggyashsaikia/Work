'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Project, Freelancer } from '@/types';
import { projectSchema } from '@/schemas';
import { demoProjects, freelancers } from '@/lib/demo/data';
type User = { id: string; email: string; name: string; role: 'client' | 'freelancer' | 'admin' };
type State = {
  projects: Project[];
  people: Freelancer[];
  user: User | null;
  loading: boolean;
  demo: boolean;
  configured: boolean;
  error: string;
  save: (p: Project) => Promise<void>;
  remove: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
};
const Context = createContext<State | null>(null);
export async function api<T = unknown>(url: string, method = 'GET', data?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed.');
  return json;
}
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]),
    [people, setPeople] = useState<Freelancer[]>([]),
    [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [demo, setDemo] = useState(true),
    [configured, setConfigured] = useState(false),
    [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      const s = await api<{ user: User | null; demo: boolean; configured: boolean }>(
        '/api/session',
      );
      setError('');
      setUser(s.user);
      setDemo(s.demo);
      setConfigured(s.configured);
      if (s.user) {
        const [p, f] = await Promise.all([
          api<Project[]>('/api/projects'),
          api<Freelancer[]>('/api/freelancers'),
        ]);
        setProjects(p.map((x) => projectSchema.parse(x)));
        setPeople(f);
      } else {
        const raw = localStorage.getItem('briefready.projects.v1');
        let saved: Project[] | null = null;
        try {
          if (raw) saved = projectSchema.array().parse(JSON.parse(raw));
        } catch {
          setError('Stored projects could not be read. Your original browser data has been kept.');
        }
        setProjects(saved ?? (s.demo ? demoProjects() : []));
        setPeople(s.demo ? freelancers : await api<Freelancer[]>('/api/freelancers'));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load workspace.');
    } finally {
      setLoading(false);
    }
  }, []);
  // Initial fetch synchronizes with the external session and storage.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);
  const save = async (p: Project) => {
    const valid = projectSchema.parse(p);
    if (user) await api('/api/projects', 'POST', valid);
    const next = [valid, ...projects.filter((x) => x.id !== p.id)];
    if (!user) localStorage.setItem('briefready.projects.v1', JSON.stringify(next));
    setProjects(next);
  };
  const remove = async (id: string) => {
    if (user) await api(`/api/projects/${id}`, 'DELETE');
    const next = projects.filter((p) => p.id !== id);
    if (!user) localStorage.setItem('briefready.projects.v1', JSON.stringify(next));
    setProjects(next);
  };
  return (
    <Context.Provider
      value={{ projects, people, user, loading, demo, configured, error, save, remove, refresh }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error('Workspace provider missing');
  return value;
}
