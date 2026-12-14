import Link from 'next/link';
import { CheckCircle2, MessageSquareText, FileText, Users, Sparkles, Layers2 } from 'lucide-react';
import { Logo } from '@/components/shell';
import { Button } from '@/components/ui/button';
export default function Landing() {
  return (
    <>
      <header className="public-header">
        <Logo />
        <nav aria-label="Public navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#for-you">For clients & freelancers</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="actions">
          <Link className="text-link muted" href="/auth">
            Sign in
          </Link>
          <Button asChild>
            <Link href="/projects/new">Start a project</Link>
          </Button>
        </div>
      </header>
      <main id="main-content" className="landing">
        <section className="hero">
          <div>
            <span className="eyebrow">CLARITY BEFORE CODE</span>
            <h1>
              Great projects start
              <br />
              with a clear brief<span className="accent">.</span>
            </h1>
            <p>
              Turn your idea into thoughtful requirements. Then connect with developers who have
              built something like it before.
            </p>
            <div className="actions">
              <Button asChild>
                <Link href="/projects/new">
                  <PlusIcon />
                  Start a Project
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/auth?mode=register&role=freelancer">Join as a Freelancer</Link>
              </Button>
            </div>
            <small className="hero-note">From idea to requirements to the right developer.</small>
          </div>
          <div className="hero-preview" aria-label="Illustrative requirements analysis preview">
            <div className="preview-bar">
              <i />
              <i />
              <i />
              <span>briefready / project workspace</span>
            </div>
            <div className="preview-body">
              <span className="eyebrow">FROM A ROUGH IDEA</span>
              <h3>A portal for our design studio</h3>
              <p>
                “We need somewhere clients can see their projects, share files, and pay invoices.
                Ideally in a couple of months…”
              </p>
              <div className="preview-result">
                <div>
                  <strong>From open questions to clear scope</strong>
                  <small>Illustrative analysis</small>
                </div>
                <Sparkles size={20} className="accent" />
              </div>
              <div className="progress-track">
                <i style={{ width: '57%' }} />
              </div>
              <div className="preview-check">
                <CheckCircle2 size={15} />
                Client portal and file sharing identified
              </div>
              <div className="preview-check">
                <CheckCircle2 size={15} />
                Payment workflow captured
              </div>
              <div className="preview-check pending">
                <MessageSquareText size={15} />
                What is your approved budget?
              </div>
              <Link className="text-link" href="/projects/new">
                Try it with your idea
              </Link>
            </div>
          </div>
        </section>
        <section className="landing-section" id="how-it-works">
          <span className="eyebrow">LESS GUESSWORK. MORE MOMENTUM.</span>
          <h2>A better path from “what if” to “let’s build.”</h2>
          <p>Work through the details that matter before anyone writes the first line of code.</p>
          <div className="steps-grid">
            {[
              {
                icon: MessageSquareText,
                title: 'Start with your own words',
                text: 'Paste an email, a chat message, or describe the problem you want to solve. No technical vocabulary required.',
              },
              {
                icon: FileText,
                title: 'Make the unknowns visible',
                text: 'Review structured requirements, answer focused questions, and agree on measurable outcomes. Your readiness score updates as you go.',
              },
              {
                icon: Users,
                title: 'Find experience that fits',
                text: 'Discover developers through relevant portfolio work. See exactly why each person matches your project, then start a conversation.',
              },
            ].map((s) => (
              <article key={s.title}>
                <span>
                  <s.icon size={24} />
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="landing-section benefits-grid" id="for-you">
          <article className="panel benefit">
            <span className="eyebrow">FOR CLIENTS</span>
            <h2>Your vision, without the ambiguity.</h2>
            <p>
              Capture scope, budgets, timelines, access rules, and acceptance criteria in one brief.
              Keep decisions together, export a shareable document, and approach developers with
              confidence.
            </p>
            <Link className="text-link" href="/projects/new">
              Bring your idea to life
            </Link>
          </article>
          <article className="panel benefit">
            <span className="eyebrow">FOR FREELANCERS</span>
            <h2>Let your experience do the talking.</h2>
            <p>
              Publish the projects you’ve delivered and the problems you’ve solved. Get discovered
              for relevant work and receive invitations grounded in a clear project brief.
            </p>
            <Link className="text-link" href="/auth?mode=register&role=freelancer">
              Build your freelancer profile
            </Link>
          </article>
        </section>
        <section className="landing-section faq" id="faq">
          <span className="eyebrow">A FEW THINGS YOU MIGHT BE WONDERING</span>
          <h2>Good questions deserve clear answers.</h2>
          {[
            {
              q: 'Can I try BriefReady without an account?',
              a: 'Yes. Analyze a request, refine requirements, discover sample matches, and export a brief in the demo. Guest projects are saved in this browser. Select a fictional demo account to exchange invitations within this browser.',
            },
            {
              q: 'Does BriefReady require an AI subscription?',
              a: 'No. The deterministic requirements engine works without external credentials. When the server is configured with Groq, assisted analysis can extract additional detail. If AI is unavailable, the local engine takes over.',
            },
            {
              q: 'How are freelancers matched?',
              a: 'Matches use relevant portfolio descriptions, skill overlap, and availability. Each result explains the evidence behind its score. Demo profiles are illustrative, and a score is a starting point for a conversation rather than a guarantee of quality.',
            },
            {
              q: 'What does a 100% readiness score mean?',
              a: 'All recorded requirements are marked resolved, weighted by priority. It means your recorded questions have answers; it does not independently certify technical feasibility or completeness. Review the full brief with your developer.',
            },
            {
              q: 'Who can see my project?',
              a: 'Demo projects and invitations stay in this browser. Demo identities are fictional and editable. Local sharing links work only in this browser; export a brief to share it across devices.',
            },
          ].map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>
        <footer className="public-footer">
          <Logo />
          <span>Clarity before code.</span>
          <nav>
            <Link href="/dashboard">Explore the workspace</Link>
            <Link href="/auth?mode=register">Create account</Link>
          </nav>
        </footer>
      </main>
    </>
  );
}
function PlusIcon() {
  return <Layers2 size={16} />;
}
