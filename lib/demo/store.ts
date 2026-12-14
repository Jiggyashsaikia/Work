import { z } from 'zod';
import { projectSchema, freelancerSchema } from '@/schemas';
import type { Project } from '@/types';
import { demoProjects, freelancers } from './data';

export const demoAccounts = [
  {
    id: 'demo-client',
    name: 'Casey Ellis',
    email: 'casey@example.invalid',
    role: 'client',
    specialty: 'Client',
  },
  ...freelancers.map((f) => ({
    id: f.id,
    name: f.name,
    email: `${f.id}@example.invalid`,
    role: 'freelancer' as const,
    specialty: f.headline,
  })),
  {
    id: 'demo-admin',
    name: 'Robin Park',
    email: 'robin@example.invalid',
    role: 'admin',
    specialty: 'Administrator',
  },
] as const;
export type DemoUser = {
  id: string;
  name: string;
  email: string;
  role: 'client' | 'freelancer' | 'admin';
};
export const DEMO_KEY = 'briefready.demo.v2';
export const DEMO_EVENT = 'briefready:demo-change';
const invitationSchema = z.object({
  id: z.uuid(),
  project_id: z.uuid(),
  freelancer_id: z.string(),
  client_id: z.string(),
  message: z.string().min(10).max(2000),
  status: z.enum(['pending', 'accepted', 'declined']),
  created_at: z.iso.datetime(),
});
export type Invitation = z.infer<typeof invitationSchema>;
const stateSchema = z.object({
  version: z.literal(2),
  accountId: z.string().nullable(),
  accounts: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(2).max(80),
      email: z.email(),
      role: z.enum(['client', 'freelancer', 'admin']),
    }),
  ),
  projects: z.array(projectSchema).max(200),
  people: z.array(freelancerSchema),
  invitations: z.array(invitationSchema).max(500),
  shares: z.record(z.string(), z.uuid()),
});
export type DemoState = z.infer<typeof stateSchema>;
export function seedState(): DemoState {
  return stateSchema.parse({
    version: 2,
    accountId: null,
    accounts: demoAccounts,
    projects: demoProjects().map((p, index) => ({
      ...p,
      ownerId: 'demo-client',
      ...(index === 0 ? { approved: true, engagement: 'invited' } : {}),
    })),
    people: freelancers,
    invitations: [
      {
        id: '65076bb7-d964-46ab-9acf-81e394f95080',
        project_id: 'e64287ea-9d6d-4d3a-9a58-ec21cbe40c82',
        freelancer_id: 'demo-alex',
        client_id: 'demo-client',
        message:
          'Hi Alex, please review our approved design studio client portal brief. Your portal experience looks relevant.',
        status: 'pending',
        created_at: '2026-12-07T12:00:00.000Z',
      },
    ],
    shares: {},
  });
}
export function readDemo(): DemoState {
  const raw = localStorage.getItem(DEMO_KEY);
  if (!raw) return seedState();
  try {
    return stateSchema.parse(JSON.parse(raw));
  } catch {
    throw new Error(
      'Demo data could not be read. Use Reset Demo Data in Settings to restore the samples.',
    );
  }
}
export function writeDemo(state: DemoState) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(stateSchema.parse(state)));
  } catch {
    throw new Error(
      'Browser storage is unavailable or full. Changes were not saved. Reset demo data or enable browser storage.',
    );
  }
  window.dispatchEvent(new Event(DEMO_EVENT));
}
export function resetDemo() {
  writeDemo(seedState());
}
export function demoUser(s: DemoState) {
  return s.accounts.find((a) => a.id === s.accountId) ?? null;
}
export function visibleProjects(s: DemoState) {
  const u = demoUser(s);
  return s.projects.filter(
    (p) =>
      u?.role === 'admin' ||
      p.ownerId === (u?.id ?? 'demo-guest') ||
      (!u && p.ownerId === 'demo-client') ||
      s.invitations.some((i) => i.project_id === p.id && i.freelancer_id === u?.id),
  );
}
function ownProject(s: DemoState, id: string) {
  const u = demoUser(s);
  const p = s.projects.find((p) => p.id === id);
  if (
    !p ||
    (p.ownerId !== (u?.id ?? 'demo-guest') && u?.role !== 'admin') ||
    u?.role === 'freelancer'
  )
    throw new Error('Only the project owner can change this brief.');
  return p;
}
function event(p: Project, text: string) {
  const at = new Date().toISOString();
  p.updatedAt = at;
  p.activity = [{ id: crypto.randomUUID(), text, at }, ...p.activity].slice(0, 100);
}
// Browser-only adapter: demo identities are deliberately editable, never secure authentication.
export function localRequest(url: string, method = 'GET', input?: unknown): unknown {
  const s = readDemo(),
    u = demoUser(s),
    path = new URL(url, window.location.origin).pathname;
  if (path === '/api/auth') {
    const a = z
      .object({ action: z.enum(['demo-login', 'logout']), accountId: z.string().optional() })
      .parse(input);
    if (a.action === 'logout') s.accountId = null;
    else {
      if (!s.accounts.some((u) => u.id === a.accountId)) throw new Error('Choose a demo account.');
      s.accountId = a.accountId!;
    }
    writeDemo(s);
    return { message: 'Demo account switched.' };
  }
  if (path === '/api/projects') {
    if (method === 'GET') return visibleProjects(s);
    const p = projectSchema.parse(input);
    if (u?.role === 'freelancer')
      throw new Error('Select the client account to create or edit projects.');
    const previous = s.projects.find((x) => x.id === p.id);
    if (previous) ownProject(s, p.id);
    p.ownerId = previous?.ownerId ?? u?.id ?? 'demo-guest';
    p.engagement = previous?.engagement;
    s.projects = [p, ...s.projects.filter((x) => x.id !== p.id)];
    writeDemo(s);
    return p;
  }
  if (path.startsWith('/api/projects/') && method === 'DELETE') {
    const id = path.split('/').pop()!;
    ownProject(s, id);
    s.projects = s.projects.filter((p) => p.id !== id);
    s.invitations = s.invitations.filter((i) => i.project_id !== id);
    s.shares = Object.fromEntries(Object.entries(s.shares).filter(([, pid]) => pid !== id));
    writeDemo(s);
    return { ok: true };
  }
  if (path === '/api/freelancers') {
    if (method === 'GET') return s.people;
    if (u?.role !== 'freelancer') throw new Error('A freelancer account is required.');
    const f = freelancerSchema.parse(input);
    if (f.id !== u.id) throw new Error('You can only edit your own profile.');
    s.people = s.people.map((p) => (p.id === u.id ? f : p));
    writeDemo(s);
    return f;
  }
  if (path === '/api/profile') {
    if (!u) throw new Error('Select a demo account first.');
    u.name = z.object({ name: z.string().min(2).max(80) }).parse(input).name;
    writeDemo(s);
    return u;
  }
  if (path === '/api/invitations') {
    if (!u) throw new Error('Select a demo account first.');
    if (method === 'GET')
      return s.invitations.filter(
        (i) => u.role === 'admin' || i.client_id === u.id || i.freelancer_id === u.id,
      );
    if (method === 'POST') {
      if (u.role !== 'client') throw new Error('Only clients can send invitations.');
      const a = z
        .object({
          project_id: z.uuid(),
          freelancer_id: z.string(),
          message: z.string().min(10).max(2000),
        })
        .parse(input);
      const p = ownProject(s, a.project_id);
      if (!p.approved) throw new Error('Approve the brief before inviting a freelancer.');
      if (!s.people.some((f) => f.id === a.freelancer_id && f.published))
        throw new Error('Freelancer not found.');
      if (
        s.invitations.some(
          (i) =>
            i.project_id === p.id && i.freelancer_id === a.freelancer_id && i.status !== 'declined',
        )
      )
        throw new Error('This freelancer already has an invitation for this project.');
      s.invitations.unshift({
        ...a,
        id: crypto.randomUUID(),
        client_id: u.id,
        status: 'pending',
        created_at: new Date().toISOString(),
      });
      if (p.engagement !== 'accepted') p.engagement = 'invited';
      event(p, `Invitation sent to ${s.people.find((f) => f.id === a.freelancer_id)!.name}`);
    } else if (method === 'PATCH') {
      const a = z.object({ id: z.uuid(), status: z.enum(['accepted', 'declined']) }).parse(input);
      const i = s.invitations.find(
        (i) => i.id === a.id && i.freelancer_id === u.id && i.status === 'pending',
      );
      if (!i || u.role !== 'freelancer')
        throw new Error('Pending invitation not found for this account.');
      i.status = a.status;
      const p = s.projects.find((p) => p.id === i.project_id)!;
      const related = s.invitations.filter((i) => i.project_id === p.id);
      p.engagement = related.some((i) => i.status === 'accepted')
        ? 'accepted'
        : related.some((i) => i.status === 'pending')
          ? 'invited'
          : 'declined';
      event(p, `${u.name} ${a.status} the project invitation`);
    } else throw new Error('Unsupported invitation operation.');
    writeDemo(s);
    return { ok: true };
  }
  if (path === '/api/matches') return { semantic: {}, source: 'portfolio' };
  if (path === '/api/shares') {
    const { project_id } = z.object({ project_id: z.uuid() }).parse(input);
    ownProject(s, project_id);
    s.shares = Object.fromEntries(Object.entries(s.shares).filter(([, id]) => id !== project_id));
    const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    if (method === 'POST') s.shares[token] = project_id;
    writeDemo(s);
    return { url: `${window.location.origin}/share/${token}`, ok: true };
  }
  throw new Error('This operation is unavailable in the browser demo.');
}
