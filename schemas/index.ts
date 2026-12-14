import { z } from 'zod';
export const requirementSchema = z.object({
  id: z.string().min(1).max(100),
  category: z.enum(['Scope', 'Users', 'Features', 'Budget', 'Timeline', 'Security', 'Success']),
  text: z.string().min(3).max(2000),
  resolved: z.boolean(),
  answer: z.string().max(2000).default(''),
  priority: z.enum(['must', 'should', 'could']).default('must'),
  sourceText: z.string().max(2000).optional(),
  issue: z.enum(['explicit', 'missing', 'ambiguous', 'conflicting', 'suggestion']).optional(),
});
export const projectSchema = z
  .object({
    id: z.uuid(),
    title: z.string().min(3).max(120),
    type: z.enum(['Web application', 'Mobile application', 'Website', 'Automation', 'Other']),
    description: z.string().max(12000),
    requirements: z.array(requirementSchema).max(80),
    updatedAt: z.iso.datetime(),
    activity: z
      .array(z.object({ id: z.string(), text: z.string().max(300), at: z.iso.datetime() }))
      .max(100),
    approved: z.boolean().default(false),
    ownerId: z.string().optional(),
    engagement: z.enum(['invited', 'accepted', 'declined']).optional(),
  })
  .superRefine((p, ctx) => {
    if (new Set(p.requirements.map((r) => r.id)).size !== p.requirements.length)
      ctx.addIssue({
        code: 'custom',
        path: ['requirements'],
        message: 'Requirement identifiers must be unique.',
      });
    if (p.approved && (!p.requirements.length || p.requirements.some((r) => !r.resolved)))
      ctx.addIssue({
        code: 'custom',
        path: ['approved'],
        message: 'Resolve every recorded requirement before approving.',
      });
  });
export const analyzeSchema = z.object({
  text: z.string().min(20, 'Please describe your project in at least 20 characters.').max(12000),
});
export const freelancerSchema = z.object({
  id: z.string(),
  name: z.string().min(2).max(80),
  headline: z.string().min(5).max(160),
  bio: z.string().max(2000),
  skills: z.array(z.string().max(40)).min(1).max(20),
  rate: z.number().min(0).max(1000),
  location: z.string().max(100),
  available: z.boolean(),
  published: z.boolean(),
  portfolio: z
    .array(
      z.object({
        title: z.string().min(3).max(120),
        description: z.string().min(10).max(2000),
        skills: z.array(z.string().max(40)).max(20),
        url: z.union([
          z.literal(''),
          z.url().refine((v) => v.startsWith('https://'), 'Use an HTTPS URL'),
        ]),
      }),
    )
    .max(12),
});
export type Requirement = z.infer<typeof requirementSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Freelancer = z.infer<typeof freelancerSchema>;
