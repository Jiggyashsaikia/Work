import type { Freelancer, Project } from '@/types';
import { analyze } from '@/lib/engine';
export const sampleRequest =
  'Build a client portal for a design studio. Clients can log in, upload files, track project milestones, and pay invoices with Stripe. Our team needs an admin dashboard with notifications. Budget is $8,000 to $12,000. Launch in 8 weeks. We need role-based access control and encrypted file storage. Success means pages load within 2 seconds for 100 concurrent users.';
export const freelancers: Freelancer[] = [
  {
    id: 'demo-alex',
    name: 'Alex Morgan',
    headline: 'Full-stack developer · SaaS & client portals',
    bio: 'I turn complex workflows into clear, dependable products. Focused on maintainable delivery from discovery to launch.',
    skills: ['Next.js', 'React', 'TypeScript', 'Supabase', 'Stripe'],
    rate: 85,
    location: 'London, UK',
    available: true,
    published: true,
    portfolio: [
      {
        title: 'Studio client portal',
        description:
          'Built a client portal for a design agency with file uploads, project milestones, Stripe invoices and role-based admin dashboard.',
        skills: ['Next.js', 'Supabase', 'Stripe'],
        url: '',
      },
    ],
  },
  {
    id: 'demo-priya',
    name: 'Priya Sharma',
    headline: 'UI/UX designer - Accessible products',
    bio: 'Seven years designing accessible products, research studies and tested prototypes.',
    skills: ['Figma', 'UI/UX', 'Accessibility', 'Prototyping', 'Design systems'],
    rate: 70,
    location: 'Bengaluru, India',
    available: true,
    published: true,
    portfolio: [
      {
        title: 'Accessible marketplace design',
        description:
          'Designed a marketplace in Figma, including user research, accessible checkout prototypes, usability tests and a reusable design system.',
        skills: ['Figma', 'UI/UX', 'Accessibility'],
        url: '',
      },
    ],
  },
  {
    id: 'demo-jamie',
    name: 'Jamie Chen',
    headline: 'Mobile engineer · Thoughtful everyday apps',
    bio: 'Mobile experiences that feel effortless. Experienced with booking flows, notifications, and offline-first tools.',
    skills: ['React Native', 'TypeScript', 'Firebase', 'Expo'],
    rate: 90,
    location: 'Toronto, Canada',
    available: true,
    published: true,
    portfolio: [
      {
        title: 'Wellness booking app',
        description:
          'Shipped a mobile application for appointment booking, push notifications and patient reminders.',
        skills: ['React Native', 'Expo', 'Firebase'],
        url: '',
      },
    ],
  },
  {
    id: 'demo-sam',
    name: 'Sam Rivera',
    headline: 'AI/ML developer - Search & automation',
    bio: 'Six years building evaluated machine learning pipelines and retrieval tools for small teams.',
    skills: ['Python', 'OpenAI', 'Machine learning', 'RAG', 'Automation'],
    rate: 60,
    location: 'Lisbon, Portugal',
    available: true,
    published: true,
    portfolio: [
      {
        title: 'Knowledge retrieval assistant',
        description:
          'Built a Python RAG assistant using OpenAI, semantic search, model evaluation and automated document processing.',
        skills: ['Python', 'OpenAI', 'RAG'],
        url: '',
      },
    ],
  },
  {
    id: 'demo-taylor',
    name: 'Taylor Brooks',
    headline: 'Backend & infrastructure - Reliable delivery',
    bio: 'Eight years delivering APIs, cloud infrastructure, observability and secure deployments.',
    skills: ['Node.js', 'PostgreSQL', 'Docker', 'AWS', 'Terraform'],
    rate: 80,
    location: 'Austin, USA',
    available: true,
    published: true,
    portfolio: [
      {
        title: 'Resilient logistics API',
        description:
          'Delivered a Node.js PostgreSQL backend with Docker, AWS infrastructure, Terraform deployments, monitoring and encrypted storage.',
        skills: ['Node.js', 'PostgreSQL', 'AWS'],
        url: '',
      },
    ],
  },
];
export function demoProjects(): Project[] {
  return [
    {
      id: 'e64287ea-9d6d-4d3a-9a58-ec21cbe40c82',
      title: 'Design studio client portal',
      type: 'Web application',
      description: sampleRequest,
      requirements: analyze(sampleRequest),
      updatedAt: '2026-12-07T10:00:00.000Z',
      approved: false,
      activity: [{ id: 'a1', text: 'All requirements clarified', at: '2026-12-07T10:00:00.000Z' }],
    },
    {
      id: '1f9aeb33-0a04-4e58-a39c-ff8836d74bb7',
      title: 'Independent makers marketplace',
      type: 'Web application',
      description:
        'Create a marketplace for independent makers. Customers can search products, pay with Stripe, and track orders. Sellers need a dashboard to manage listings.',
      requirements: analyze(
        'Create a marketplace for independent makers. Customers can search products, pay with Stripe, and track orders. Sellers need a dashboard to manage listings.',
      ),
      updatedAt: '2026-12-06T14:00:00.000Z',
      approved: false,
      activity: [
        {
          id: 'a2',
          text: 'Requirements extracted from a sample request',
          at: '2026-12-06T14:00:00.000Z',
        },
      ],
    },
    {
      id: '696bb369-ec0d-4c5c-a62e-11ad324260c6',
      title: 'A new home for our studio',
      type: 'Website',
      description: 'We are exploring a new portfolio website for our creative studio.',
      requirements: analyze(''),
      updatedAt: '2026-12-05T09:00:00.000Z',
      approved: false,
      activity: [{ id: 'a3', text: 'Sample draft created', at: '2026-12-05T09:00:00.000Z' }],
    },
  ];
}
