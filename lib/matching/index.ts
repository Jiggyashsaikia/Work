import type { Freelancer, Project } from '@/types';
const tokens = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9.+]/g, ' ')
      .split(/\s+/)
      .map((t) => t.replace(/^[.+]+|[.+]+$/g, ''))
      .filter(
        (x) =>
          x.length > 2 &&
          ![
            'the',
            'and',
            'with',
            'for',
            'our',
            'need',
            'this',
            'that',
            'from',
            'will',
            'can',
            'have',
            'built',
            'build',
            'project',
          ].includes(x),
      ),
  );
export function matchFreelancers(
  project: Project,
  people: Freelancer[],
  semantic: Record<string, number> = {},
) {
  const brief = tokens(
    project.description + ' ' + project.requirements.map((r) => r.text + ' ' + r.answer).join(' '),
  );
  return people
    .filter((f) => f.published)
    .map((f) => {
      const evidence = f.portfolio
        .map((p) => ({
          project: p,
          overlap: [...tokens(p.description + ' ' + p.skills.join(' '))].filter((t) =>
            brief.has(t),
          ),
        }))
        .sort((a, b) => b.overlap.length - a.overlap.length);
      const skills = f.skills.filter((s) => [...tokens(s)].some((t) => brief.has(t)));
      const best = evidence[0];
      const lexical = Math.min(
        100,
        Math.round(
          Math.min(65, (best?.overlap.length ?? 0) * 6) +
            Math.min(25, skills.length * 8) +
            (f.available ? 10 : 0),
        ),
      );
      const sim = semantic[f.id];
      const score =
        sim === undefined
          ? lexical
          : Math.round(lexical * 0.7 + Math.max(0, Math.min(1, sim)) * 30);
      return {
        freelancer: f,
        score,
        evidence: best?.project,
        overlap: best?.overlap ?? [],
        reasons: [
          best?.overlap.length
            ? `Relevant work: ${best.project.title} (${best.overlap.slice(0, 5).join(', ')})`
            : 'No direct portfolio overlap found',
          skills.length ? `Relevant skills: ${skills.join(', ')}` : 'Review stack compatibility',
          f.available ? 'Available for new projects' : 'Availability needs confirmation',
          ...(sim === undefined
            ? []
            : [`Semantic similarity: ${Math.round(sim * 100)}% (30% of score)`]),
        ],
      };
    })
    .sort((a, b) => b.score - a.score);
}
