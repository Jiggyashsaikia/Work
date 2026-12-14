import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  localRequest,
  readDemo,
  resetDemo,
  DEMO_KEY,
  seedState,
  writeDemo,
  demoAccounts,
} from '@/lib/demo/store';
import { analyze, createProject, status } from '@/lib/engine';
import { matchFreelancers } from '@/lib/matching';
import { freelancers, sampleRequest } from '@/lib/demo/data';
let storage: Map<string, string>;
beforeEach(() => {
  storage = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { location: { origin: 'http://localhost:3000' } }),
  );
});
afterEach(() => vi.unstubAllGlobals());
const login = (accountId: string) =>
  localRequest('/api/auth', 'POST', { action: 'demo-login', accountId });
describe('database-free browser data access', () => {
  it('seeds seven separate identities and five freelancer specialties', () => {
    expect(demoAccounts).toHaveLength(7);
    expect(seedState().people).toHaveLength(5);
    expect(new Set(demoAccounts.map((a) => a.id)).size).toBe(7);
  });
  it('persists the complete invitation workflow and enforces role ownership', () => {
    login('demo-client');
    const p = createProject(
      'Test portal',
      'Web application',
      sampleRequest,
      analyze(sampleRequest),
    );
    p.approved = true;
    localRequest('/api/projects', 'POST', p);
    const invite = {
      project_id: p.id,
      freelancer_id: 'demo-sam',
      message: 'Please review this approved project brief.',
    };
    localRequest('/api/invitations', 'POST', invite);
    expect(() => localRequest('/api/invitations', 'POST', invite)).toThrow('already');
    const i = readDemo().invitations.find((i) => i.project_id === p.id)!;
    login('demo-priya');
    expect(localRequest('/api/projects') as unknown[]).toHaveLength(0);
    expect(() =>
      localRequest('/api/invitations', 'PATCH', { id: i.id, status: 'accepted' }),
    ).toThrow('not found');
    login('demo-sam');
    expect((localRequest('/api/projects') as { id: string }[]).some((x) => x.id === p.id)).toBe(
      true,
    );
    expect(() => localRequest('/api/projects', 'POST', p)).toThrow('client');
    expect(() => localRequest(`/api/projects/${p.id}`, 'DELETE')).toThrow('owner');
    localRequest('/api/invitations', 'PATCH', { id: i.id, status: 'accepted' });
    expect(() =>
      localRequest('/api/invitations', 'PATCH', { id: i.id, status: 'declined' }),
    ).toThrow('not found');
    login('demo-client');
    const persisted = readDemo().projects.find((x) => x.id === p.id)!;
    expect(status(persisted)).toBe('Developer engaged');
    expect(persisted.activity[0].text).toContain('accepted');
    localRequest(`/api/projects/${p.id}`, 'DELETE');
    expect(readDemo().invitations.some((i) => i.project_id === p.id)).toBe(false);
  });
  it('requires approval and limits publishing to the selected freelancer', () => {
    login('demo-client');
    const p = createProject('Draft portal', 'Other', 'A request', []);
    localRequest('/api/projects', 'POST', p);
    expect(() =>
      localRequest('/api/invitations', 'POST', {
        project_id: p.id,
        freelancer_id: 'demo-alex',
        message: 'Please join this project.',
      }),
    ).toThrow('Approve');
    login('demo-sam');
    expect(() => localRequest('/api/freelancers', 'POST', freelancers[0])).toThrow('own');
    const own = freelancers.find((f) => f.id === 'demo-sam')!;
    localRequest('/api/freelancers', 'POST', { ...own, rate: 95 });
    expect(readDemo().people.find((f) => f.id === own.id)?.rate).toBe(95);
  });
  it('recovers malformed storage only through explicit reset and reports failed writes', () => {
    storage.set(DEMO_KEY, '{broken');
    expect(() => readDemo()).toThrow('Reset Demo Data');
    expect(storage.get(DEMO_KEY)).toBe('{broken');
    resetDemo();
    expect(readDemo()).toEqual(seedState());
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('quota');
      },
    });
    expect(() => writeDemo(seedState())).toThrow('not saved');
  });
  it('revokes local links and resets all account state', () => {
    login('demo-client');
    const id = readDemo().projects[0].id;
    const result = localRequest('/api/shares', 'POST', { project_id: id }) as { url: string };
    expect(Object.keys(readDemo().shares)[0]).toBe(result.url.split('/').pop());
    localRequest('/api/shares', 'DELETE', { project_id: id });
    expect(readDemo().shares).toEqual({});
    resetDemo();
    expect(readDemo().accountId).toBeNull();
    expect(readDemo().projects).toHaveLength(3);
  });
});
describe('project-specific matching', () => {
  it('changes leaders for design, AI, mobile and backend requests', () => {
    for (const [text, type, id] of [
      ['Figma UI/UX accessibility prototypes and design systems', 'Website', 'demo-priya'],
      ['Python OpenAI machine learning RAG semantic search automation', 'Automation', 'demo-sam'],
      [
        'React Native Expo Firebase mobile appointment booking notifications',
        'Mobile application',
        'demo-jamie',
      ],
      ['Node.js PostgreSQL Docker AWS Terraform infrastructure monitoring', 'Other', 'demo-taylor'],
    ] as const) {
      const p = createProject('Match test', type, text, []);
      expect(matchFreelancers(p, freelancers)[0].freelancer.id).toBe(id);
    }
  });
  it('scores budget compatibility only when currency and workload can be assessed', () => {
    const p = createProject(
      'Budget test',
      'Other',
      'Develop an API',
      analyze('Hourly budget is $75 per hour.'),
    );
    const m = matchFreelancers(p, freelancers);
    expect(m.find((m) => m.freelancer.id === 'demo-sam')?.reasons.join(' ')).toContain(
      'Within stated USD budget',
    );
    expect(m.find((m) => m.freelancer.id === 'demo-alex')?.reasons.join(' ')).toContain(
      'Exceeds stated USD budget',
    );
  });
});
