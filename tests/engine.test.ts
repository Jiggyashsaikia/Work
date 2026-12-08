import { describe, it, expect } from 'vitest';
import { analyze, createProject, readiness, exportBrief, status } from '@/lib/engine';
import { sampleRequest, freelancers } from '@/lib/demo/data';
import { matchFreelancers } from '@/lib/matching';
import { analyzeSchema, projectSchema, freelancerSchema } from '@/schemas';
import { guardOrigin, body } from '@/lib/security/api';
describe('requirements engine', () => {
  it('surfaces every missing category without inventing answers', () => {
    const r = analyze('I have an idea.');
    expect(r).toHaveLength(7);
    expect(r.every((x) => !x.resolved && !x.answer)).toBe(true);
    expect(readiness(r)).toBe(0);
  });
  it('extracts stated facts and identifies a fully specified sample', () => {
    const r = analyze(sampleRequest);
    expect(readiness(r)).toBe(100);
    expect(r.find((x) => x.category === 'Budget')?.text).toContain('$8,000');
  });
  it('flags ambiguous requests', () => {
    const r = analyze('Build a simple app ASAP for users.');
    expect(r.filter((x) => x.resolved)).toHaveLength(0);
  });
  it('surfaces conflicting explicit budget statements', () => {
    const r = analyze('Our budget is $5000. The budget is $9000.');
    expect(r.find((x) => x.category === 'Budget')?.resolved).toBe(false);
    expect(r.find((x) => x.category === 'Budget')?.text).toContain('Conflicting budget');
  });
  it('weights must-have requirements above could-have requirements', () => {
    const r = analyze('').slice(0, 2);
    r[0].resolved = true;
    r[1].priority = 'could';
    expect(readiness(r)).toBe(75);
  });
  it('handles empty requirements', () => expect(readiness([])).toBe(0));
  it('creates validated resumable projects and exports decisions', () => {
    const p = createProject(
      'Test portal',
      'Web application',
      sampleRequest,
      analyze(sampleRequest),
    );
    p.requirements[0].answer = 'Deliver a responsive web portal';
    expect(projectSchema.parse(p)).toEqual(p);
    expect(status(p)).toBe('Development ready');
    expect(exportBrief(p)).toContain('Decision: Deliver a responsive web portal');
  });
});
describe('matching', () => {
  it('ranks demonstrated relevant work first and explains why', () => {
    const p = createProject(
      'Studio portal',
      'Web application',
      sampleRequest,
      analyze(sampleRequest),
    );
    const m = matchFreelancers(p, freelancers);
    expect(m[0].freelancer.id).toBe('demo-alex');
    expect(m[0].evidence?.title).toBe('Studio client portal');
    expect(m[0].reasons.join(' ')).toContain('Stripe');
    expect(m.every((x) => x.score >= 0 && x.score <= 100)).toBe(true);
  });
  it('never recommends unpublished profiles', () => {
    const p = createProject('Test', 'Other', 'anything', []);
    expect(
      matchFreelancers(
        p,
        freelancers.map((f) => ({ ...f, published: false })),
      ),
    ).toHaveLength(0);
  });
  it('does not invent experience for empty portfolios', () => {
    const p = createProject('Test', 'Other', 'anything', []);
    expect(matchFreelancers(p, [{ ...freelancers[0], portfolio: [] }])[0].reasons[0]).toContain(
      'No direct',
    );
  });
});
describe('validation and request boundaries', () => {
  it('rejects oversized requests and missing descriptions', () => {
    expect(analyzeSchema.safeParse({ text: 'short' }).success).toBe(false);
    expect(analyzeSchema.safeParse({ text: 'a'.repeat(12001) }).success).toBe(false);
  });
  it('rejects script links in published portfolios', () => {
    expect(
      freelancerSchema.safeParse({
        ...freelancers[0],
        portfolio: [{ ...freelancers[0].portfolio[0], url: 'javascript:alert(1)' }],
      }).success,
    ).toBe(false);
  });
  it('rejects foreign origins', () => {
    expect(() =>
      guardOrigin(
        new Request('http://localhost:3000/api/projects', {
          headers: { origin: 'https://attacker.example' },
        }),
      ),
    ).toThrow('origin');
  });
  it('rejects oversized bodies independent of content-length', async () => {
    await expect(
      body(new Request('http://localhost', { method: 'POST', body: 'a'.repeat(100001) })),
    ).rejects.toThrow('large');
  });
  it('rejects invalid JSON', async () => {
    await expect(
      body(new Request('http://localhost', { method: 'POST', body: 'oops' })),
    ).rejects.toThrow('JSON');
  });
});
