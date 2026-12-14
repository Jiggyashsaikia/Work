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
    project.description +
      ' ' +
      project.requirements
        .filter((r) => r.resolved)
        .map((r) => r.text + ' ' + r.answer)
        .join(' '),
  );
  const budgetText = project.requirements
    .filter((r) => r.category === 'Budget' && r.resolved)
    .map((r) => r.answer || r.text)
    .join(' ');
  const amounts = [...budgetText.matchAll(/\$\s*([\d,]+(?:\.\d+)?)/g)].map((m) =>
    Number(m[1].replaceAll(',', '')),
  );
  const hourly = /(?:\/\s*h|per hour|hourly)/i.test(budgetText);
  const cap = amounts.length ? Math.max(...amounts) : undefined;
  const hoursMatch = (
    project.description +
    ' ' +
    project.requirements
      .filter((r) => r.resolved)
      .map((r) => r.answer)
      .join(' ')
  ).match(/(\d+)\s*hours?\b/i);
  const hours = hoursMatch ? Number(hoursMatch[1]) : undefined;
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
      const categoryFit = [
        ...tokens(f.headline + ' ' + f.portfolio.map((p) => p.description).join(' ')),
      ].some((t) => tokens(project.type).has(t));
      const estimatedCost = hourly ? f.rate : hours ? f.rate * hours : undefined;
      const budgetFit =
        cap !== undefined && estimatedCost !== undefined ? estimatedCost <= cap : undefined;
      const lexical = Math.min(
        100,
        Math.round(
          Math.min(50, (best?.overlap.length ?? 0) * 5) +
            Math.min(25, skills.length * 8) +
            (f.available ? 10 : 0) +
            (categoryFit ? 5 : 0) +
            (budgetFit === true ? 10 : 0),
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
          categoryFit
            ? `Relevant project category: ${project.type}`
            : 'Confirm category experience',
          budgetFit === undefined
            ? cap === undefined
              ? 'Budget compatibility needs a confirmed USD budget'
              : 'Confirm estimated hours to assess total budget compatibility'
            : budgetFit
              ? `Within stated USD budget at $${f.rate}/hr`
              : `Exceeds stated USD budget at $${f.rate}/hr`,
          ...(sim === undefined
            ? []
            : [`Semantic similarity: ${Math.round(sim * 100)}% (30% of score)`]),
        ],
      };
    })
    .sort((a, b) => b.score - a.score);
}
