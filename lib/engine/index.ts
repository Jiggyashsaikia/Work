import type { Project, Requirement } from '@/types';
const checks: { category: Requirement['category']; pattern: RegExp; question: string }[] = [
  {
    category: 'Scope',
    pattern: /\b(build|create|develop|website|app|platform|portal|automate)\b/i,
    question: 'What are the main deliverables, and what is out of scope?',
  },
  {
    category: 'Users',
    pattern: /\b(customer|client|user|admin|team|staff|student|patient|member)s?\b/i,
    question: 'Who will use this, and what can each role do?',
  },
  {
    category: 'Features',
    pattern: /\b(login|dashboard|payment|search|book|upload|report|integrat|notification|track)/i,
    question: 'What are the essential features for the first release?',
  },
  {
    category: 'Budget',
    pattern: /(?:[$₹€£]\s?\d|\b\d[\d,]*\s?(?:usd|inr|eur|dollars|rupees)\b)/i,
    question: 'What is the approved budget range and currency?',
  },
  {
    category: 'Timeline',
    pattern:
      /\b(\d+\s*(week|month|day)s?|deadline|by (january|february|march|april|may|june|july|august|september|october|november|december))\b/i,
    question: 'When must the first release launch? Include any milestones.',
  },
  {
    category: 'Security',
    pattern:
      /\b(encrypt|gdpr|permission|access control|security|two.factor|2fa|privacy|authentication)\b/i,
    question: 'What authentication, access controls, and data privacy rules are needed?',
  },
  {
    category: 'Success',
    pattern: /\b(\d+\s?(%|seconds|ms|concurrent)|acceptance|success metric|measured by)\b/i,
    question: 'How will you measure success? Define testable acceptance criteria.',
  },
];
export function analyze(text: string): Requirement[] {
  const sentences = text.split(/(?<=[.!?\n])\s+/).filter(Boolean);
  return checks.map((c, i) => {
    const evidence = sentences.filter((s) => c.pattern.test(s));
    const ambiguous = evidence.some((s) =>
      /\b(asap|simple|fast|cheap|maybe|etc|user.friendly|scalable|soon|tbd)\b/i.test(s),
    );
    const budgetStatements = evidence.filter((s) => /\bbudget\b/i.test(s));
    const conflicting =
      c.category === 'Budget' &&
      budgetStatements.length > 1 &&
      new Set(budgetStatements.map((s) => s.match(/[$₹€£]\s?[\d,]+/g)?.join(',') || s)).size > 1;
    return {
      id: `req-${i}`,
      category: c.category,
      text: evidence.length
        ? (
            evidence.join(' ') +
            (conflicting ? ' Conflicting budget statements: confirm the agreed range.' : '')
          ).slice(0, 2000)
        : c.question,
      resolved: evidence.length > 0 && !ambiguous && !conflicting,
      answer: '',
      priority: 'must',
      sourceText: (evidence[0] || '').slice(0, 2000),
      issue: conflicting
        ? 'conflicting'
        : ambiguous
          ? 'ambiguous'
          : evidence.length
            ? 'explicit'
            : 'missing',
    };
  });
}
export function readiness(requirements: Requirement[]) {
  if (!requirements.length) return 0;
  const weight = { must: 3, should: 2, could: 1 };
  return Math.round(
    (100 * requirements.reduce((s, r) => s + (r.resolved ? weight[r.priority] : 0), 0)) /
      requirements.reduce((s, r) => s + weight[r.priority], 0),
  );
}
export function status(project: Project) {
  if (project.engagement === 'accepted') return 'Developer engaged';
  if (project.engagement === 'invited') return 'Invitation pending';
  const score = readiness(project.requirements);
  return score === 100 ? 'Development ready' : score > 0 ? 'Needs clarification' : 'Draft';
}
export function createProject(
  title: string,
  type: Project['type'],
  description: string,
  requirements: Requirement[],
): Project {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title,
    type,
    description,
    requirements,
    updatedAt: now,
    approved: false,
    activity: [
      { id: crypto.randomUUID(), text: 'Project created and requirements analyzed', at: now },
    ],
  };
}
export function exportBrief(p: Project) {
  return `# ${p.title}\n\n${p.type} · Readiness: ${readiness(p.requirements)}%\n\n## Original request\n${p.description}\n\n## Requirements\n${p.requirements.map((r) => `### ${r.category} [${r.priority}]\n${r.text}\n${r.issue ? `Extraction: ${r.issue} (reviewed by owner before approval)\n` : ''}${r.sourceText ? `Source: ${r.sourceText}\n` : ''}${r.answer ? `Decision: ${r.answer}\n` : ''}Status: ${r.resolved ? 'Resolved' : 'Needs clarification'}`).join('\n\n')}\n\nApproval: ${p.approved ? 'Approved' : 'Pending'}\nUpdated: ${p.updatedAt}\n`;
}
