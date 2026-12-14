'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, FilePenLine, Check, LoaderCircle, Lightbulb } from 'lucide-react';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { createProject, analyze } from '@/lib/engine';
import { sampleRequest } from '@/lib/demo/data';
import type { Requirement, Project } from '@/types';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
export default function NewProject() {
  const [mode, setMode] = useState('assisted'),
    [title, setTitle] = useState(''),
    [type, setType] = useState<Project['type']>('Web application'),
    [text, setText] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const { save, loading } = useWorkspace(),
    router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || loading) return;
    setError('');
    if (title.trim().length < 3 || text.trim().length < 20) {
      setError('Add a title of at least 3 characters and a request of at least 20 characters.');
      return;
    }
    setBusy(true);
    try {
      let requirements: Requirement[];
      if (mode === 'assisted') {
        const result = await api<{
          requirements: Requirement[];
          source: string;
          reason?: string;
          retryAfter?: number;
        }>('/api/analyze', 'POST', { text });
        requirements = result.requirements;
        toast.info(
          result.source === 'groq'
            ? 'Analyzed with Groq'
            : result.source === 'fallback'
              ? 'AI unavailable. Used the deterministic requirements engine.' +
                (result.reason === 'rate_limit'
                  ? ` Groq rate limit reached; retry in ${result.retryAfter || 60} seconds.`
                  : result.reason === 'invalid_key'
                    ? ' Check the server Groq key or model permissions.'
                    : result.reason === 'timeout'
                      ? ' Groq timed out.'
                      : result.reason === 'token_limit'
                        ? ' Groq token limit reached; try a shorter description.'
                        : result.reason === 'unsupported_configuration'
                          ? ' Check the configured Groq model and JSON schema support.'
                          : result.reason === 'invalid_response'
                            ? ' Groq returned an incomplete or invalid response.'
                            : result.reason === 'network'
                              ? ' Groq could not be reached.'
                              : '')
              : 'Analyzed with the local requirements engine.',
        );
      } else {
        requirements = analyze('').map((r) => ({ ...r, resolved: false }));
      }
      const p = createProject(title.trim(), type, text.trim(), requirements);
      await save(p);
      router.push(`/projects/${p.id}`);
      toast.success('Project created');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="creation-layout">
      <div className="page-heading">
        <div>
          <div className="eyebrow">A GOOD PROJECT STARTS WITH CLARITY</div>
          <h1>What are you building?</h1>
          <p>A rough idea is all you need. We’ll help you work out the details.</p>
        </div>
      </div>
      <div className="creation-grid">
        <form className="panel creation-form" onSubmit={submit}>
          <div className="mode-tabs">
            <button
              type="button"
              className={mode === 'assisted' ? 'selected' : ''}
              onClick={() => setMode('assisted')}
            >
              <Sparkles size={17} />
              AI-assisted
            </button>
            <button
              type="button"
              className={mode === 'manual' ? 'selected' : ''}
              onClick={() => setMode('manual')}
            >
              <FilePenLine size={17} />
              Start from scratch
            </button>
          </div>
          <label>
            Project name
            <input
              required
              minLength={3}
              maxLength={120}
              placeholder="e.g. A client portal for my design studio"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Project type
            <select
              aria-label="Project type"
              value={type}
              onChange={(e) => setType(e.target.value as Project['type'])}
            >
              {['Web application', 'Mobile application', 'Website', 'Automation', 'Other'].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
          <label>
            {mode === 'assisted' ? 'Tell us about your project' : 'Project overview'}
            <span className="label-hint">
              Paste a client email, a chat message, or describe your idea in your own words.
            </span>
            <textarea
              required
              minLength={20}
              maxLength={12000}
              rows={10}
              placeholder="I run a design studio and need a portal where clients can…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <div className="form-meta">
            <button
              className="text-link"
              type="button"
              onClick={() => {
                setText(sampleRequest);
                if (!title) setTitle('Design studio client portal');
              }}
            >
              Try a sample request
            </button>
            <span>{text.length.toLocaleString()} / 12,000</span>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-footer">
            <p>
              Saved{' '}
              {useWorkspace().user
                ? 'to your cloud workspace'
                : 'in this browser. No account required.'}
            </p>
            <Button disabled={busy || loading} type="submit">
              {busy ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}{' '}
              {busy
                ? 'Analyzing your request…'
                : mode === 'assisted'
                  ? 'Generate project brief'
                  : 'Create project'}
            </Button>
          </div>
        </form>
        <aside className="creation-help">
          <span className="help-icon">
            <Lightbulb size={23} />
          </span>
          <h2>Messy ideas welcome.</h2>
          <p>
            You don’t need to speak developer. Tell us what you’re trying to achieve, and we’ll turn
            it into a structured starting point.
          </p>
          <ul>
            {[
              'Identify the core requirements',
              'Surface missing details and ambiguity',
              'Create a measurable readiness score',
              'Find people with relevant experience',
            ].map((t) => (
              <li key={t}>
                <Check size={16} />
                {t}
              </li>
            ))}
          </ul>
          <div className="privacy-note">
            <strong>Your idea stays yours.</strong>
            <p>
              Guest projects stay in your browser. When configured, AI-assisted analysis sends your
              request to Groq.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
