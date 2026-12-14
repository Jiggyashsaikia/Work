'use client';
import { resetDemo } from '@/lib/demo/store';
import { useState } from 'react';
import Link from 'next/link';
import { ImportProjects } from '@/components/import-projects';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { freelancerSchema } from '@/schemas';
import type { Freelancer } from '@/types';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { toast } from 'sonner';
function ProfileEditor({ initial }: { initial: Freelancer }) {
  const [f, setF] = useState(initial),
    [skills, setSkills] = useState(initial.skills.join(', ')),
    [busy, setBusy] = useState(false);
  const { refresh } = useWorkspace();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const profile = freelancerSchema.parse({
        ...f,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await api('/api/freelancers', 'POST', profile);
      await refresh();
      toast.success(profile.published ? 'Freelancer profile published' : 'Draft profile saved');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>Freelancer profile</h2>
      <p>
        Show the experience behind your skills. These details appear in discovery when published.
      </p>
      <label>
        Display name
        <input
          required
          minLength={2}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
      </label>
      <label>
        Headline
        <input
          required
          minLength={5}
          maxLength={160}
          value={f.headline}
          onChange={(e) => setF({ ...f, headline: e.target.value })}
        />
      </label>
      <label>
        About you
        <textarea
          maxLength={2000}
          value={f.bio}
          onChange={(e) => setF({ ...f, bio: e.target.value })}
        />
      </label>
      <label>
        Skills, separated by commas
        <input required value={skills} onChange={(e) => setSkills(e.target.value)} />
      </label>
      <div className="grid-fields">
        <label>
          Hourly rate (USD)
          <input
            type="number"
            min={0}
            max={1000}
            required
            value={f.rate}
            onChange={(e) => setF({ ...f, rate: Number(e.target.value) })}
          />
        </label>
        <label>
          Location
          <input
            maxLength={100}
            value={f.location}
            onChange={(e) => setF({ ...f, location: e.target.value })}
          />
        </label>
      </div>
      <h3 style={{ marginTop: 24 }}>Demonstrated work</h3>
      {f.portfolio.map((p, i) => (
        <div className="portfolio" key={i}>
          <label>
            Project title
            <input
              minLength={3}
              required
              maxLength={120}
              value={p.title}
              onChange={(e) =>
                setF({
                  ...f,
                  portfolio: f.portfolio.map((x, j) =>
                    j === i ? { ...x, title: e.target.value } : x,
                  ),
                })
              }
            />
          </label>
          <label>
            What did you build and deliver?
            <textarea
              minLength={10}
              required
              maxLength={2000}
              value={p.description}
              onChange={(e) =>
                setF({
                  ...f,
                  portfolio: f.portfolio.map((x, j) =>
                    j === i ? { ...x, description: e.target.value } : x,
                  ),
                })
              }
            />
          </label>
          <label>
            Project skills, separated by commas
            <input
              value={p.skills.join(', ')}
              onChange={(e) =>
                setF({
                  ...f,
                  portfolio: f.portfolio.map((x, j) =>
                    j === i ? { ...x, skills: e.target.value.split(',').map((s) => s.trim()) } : x,
                  ),
                })
              }
            />
          </label>
          <label>
            Project URL (optional, HTTPS)
            <input
              type="url"
              placeholder="https://…"
              value={p.url}
              onChange={(e) =>
                setF({
                  ...f,
                  portfolio: f.portfolio.map((x, j) =>
                    j === i ? { ...x, url: e.target.value } : x,
                  ),
                })
              }
            />
          </label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setF({ ...f, portfolio: f.portfolio.filter((_, j) => j !== i) })}
          >
            Remove portfolio item
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={f.portfolio.length >= 12}
        onClick={() =>
          setF({
            ...f,
            portfolio: [...f.portfolio, { title: '', description: '', skills: [], url: '' }],
          })
        }
      >
        <Plus size={15} />
        Add portfolio project
      </Button>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={f.available}
          onChange={(e) => setF({ ...f, available: e.target.checked })}
        />
        Available for new projects
      </label>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={f.published}
          onChange={(e) => setF({ ...f, published: e.target.checked })}
        />
        Publish profile for discovery
      </label>
      <Button disabled={busy}>
        <Save size={15} />
        {busy ? 'Saving…' : 'Save freelancer profile'}
      </Button>
    </form>
  );
}
export default function Settings() {
  const { user, people, demo, refresh } = useWorkspace(),
    [name, setName] = useState(''),
    [password, setPassword] = useState(''),
    [deleting, setDeleting] = useState(false),
    [busy, setBusy] = useState(false);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">MAKE YOURSELF AT HOME</div>
          <h1>Profile & settings</h1>
          <p>Keep your profile current and your account in your control.</p>
        </div>
      </div>
      {demo && (
        <section className="panel padded settings-form">
          <h2>Browser demonstration</h2>
          <p>
            Fictional accounts and all demo projects, profiles, invitations and local sharing links
            live in this browser only. Reset restores the original samples and signs out the
            selected demo account.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              try {
                resetDemo();
                toast.success('Demo data reset');
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          >
            Reset Demo Data
          </Button>
          <Link href="/auth" className="text-link">
            Switch demo account
          </Link>
        </section>
      )}
      {user ? (
        <div className="settings-form">
          {!demo && <ImportProjects />}
          <section className="panel">
            <h2>Account details</h2>
            <p>
              {user.email} · {user.role}
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await api('/api/profile', 'POST', { name });
                  await refresh();
                  toast.success('Profile updated');
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label>
                Your name
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  placeholder={user.name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <Button disabled={busy || name.length < 2}>Update profile</Button>
            </form>
          </section>
          {user.role === 'freelancer' && (
            <section className="panel">
              <ProfileEditor
                key={user.id}
                initial={
                  people.find((f) => f.id === user.id) || {
                    id: user.id,
                    name: user.name || '',
                    headline: '',
                    bio: '',
                    skills: [],
                    rate: 75,
                    location: '',
                    available: true,
                    published: false,
                    portfolio: [],
                  }
                }
              />
            </section>
          )}
          {!demo && (
            <section className="panel danger-zone">
              <h2>Delete account</h2>
              <p>
                This deletes your account, projects, invitations, and freelancer profile
                permanently. Public sharing links will stop working.
              </p>
              <label>
                Confirm your current password
                <input
                  type="password"
                  autoComplete="current-password"
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <Button
                variant="destructive"
                disabled={password.length < 10}
                onClick={() => setDeleting(true)}
              >
                <Trash2 size={15} />
                Delete my account
              </Button>
            </section>
          )}
        </div>
      ) : (
        <div className="panel padded settings-form">
          <h2>You’re in a local workspace.</h2>
          <p>
            Your projects are stored in this browser. Select a demo account to publish a fictional
            profile or exchange local project invitations.
          </p>
          <Button asChild>
            <Link href="/auth?mode=register">Select demo account</Link>
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Permanently delete your account?"
        description="All records owned by this account will be deleted. You cannot recover them."
        onConfirm={() => {
          void api('/api/auth', 'POST', { action: 'delete', password })
            .then(async () => {
              await refresh();
              toast.success('Account deleted');
            })
            .catch((e) => toast.error(e.message));
        }}
      />
    </>
  );
}
