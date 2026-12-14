'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Project, Freelancer } from '@/types';
import { projectSchema } from '@/schemas';
import { demoProjects, freelancers } from '@/lib/demo/data';
import {
  localRequest,
  readDemo,
  demoUser,
  visibleProjects,
  DEMO_EVENT,
  DEMO_KEY,
} from '@/lib/demo/store';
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
let browserDemo: boolean | undefined;
const analyses = new Map<string, Promise<unknown>>();
async function analyzeOnce(data: unknown): Promise<unknown> {
  const key = JSON.stringify(data);
  const cached = analyses.get(key);
  if (cached) return cached;
  const pending = fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: key,
  })
    .then(async (res) => {
      const value = await res.json();
      if (!res.ok) throw new Error(value.error || 'Analysis failed.');
      if (value.source === 'fallback') analyses.delete(key);
      return value;
    })
    .catch((e) => {
      analyses.delete(key);
      throw e;
    });
  if (analyses.size >= 20) analyses.delete(analyses.keys().next().value!);
  analyses.set(key, pending);
  return pending;
}
export async function api<T = unknown>(url: string, method = 'GET', data?: unknown): Promise<T> {
  if (browserDemo === undefined && url !== '/api/session') await api('/api/session');
  if (url === '/api/analyze' && method === 'POST') return (await analyzeOnce(data)) as T;
  if (browserDemo && url !== '/api/session' && url !== '/api/analyze')
    return localRequest(url, method, data) as T;
  const res = await fetch(url, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed.');
  if (url === '/api/session') browserDemo = json.demo;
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
  const loadLocal = useCallback(() => {
    try {
      const s = readDemo();
      setProjects(visibleProjects(s));
      setPeople(s.people);
      setUser(demoUser(s));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, []);
  const refresh = useCallback(async () => {
    try {
      if (browserDemo) {
        loadLocal();
        return;
      }
      const s = await api<{ user: User | null; demo: boolean; configured: boolean }>(
        '/api/session',
      );
      setError('');
      setUser(s.user);
      setDemo(s.demo);
      setConfigured(s.configured);
      if (s.demo) {
        loadLocal();
        return;
      }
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
  }, [loadLocal]);
  useEffect(() => {
    const sync = () => {
      if (browserDemo) loadLocal();
    };
    const storage = (e: StorageEvent) => {
      if (e.key === DEMO_KEY || e.key === null) sync();
    };
    window.addEventListener(DEMO_EVENT, sync);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener(DEMO_EVENT, sync);
      window.removeEventListener('storage', storage);
    };
  }, [loadLocal]);
  // Initial fetch synchronizes with the external session and storage.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);
  const save = async (p: Project) => {
    const valid = projectSchema.parse(p);
    if (demo) {
      await api('/api/projects', 'POST', valid);
      return;
    }
    if (user) await api('/api/projects', 'POST', valid);
    const next = [valid, ...projects.filter((x) => x.id !== p.id)];
    if (!user) localStorage.setItem('briefready.projects.v1', JSON.stringify(next));
    setProjects(next);
  };
  const remove = async (id: string) => {
    if (demo) {
      await api(`/api/projects/${id}`, 'DELETE');
      return;
    }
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
