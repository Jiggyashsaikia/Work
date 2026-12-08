'use client';
import { useState } from 'react';
import { projectSchema } from '@/schemas';
import { useWorkspace } from '@/hooks/use-workspace';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
export function ImportProjects() {
  const { save, refresh } = useWorkspace(),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  return (
    <section className="panel">
      <h2>Bring your local briefs with you</h2>
      <p>
        If you started as a guest in this browser, import your saved projects into this account.
        Local copies stay in your browser.
      </p>
      <Button
        variant="outline"
        disabled={busy || done}
        onClick={async () => {
          setBusy(true);
          try {
            const projects = projectSchema
              .array()
              .parse(JSON.parse(localStorage.getItem('briefready.projects.v1') || '[]'));
            if (!projects.length) {
              toast.info('No saved guest projects in this browser.');
              return;
            }
            for (const p of projects) {
              await save({ ...p, id: crypto.randomUUID(), updatedAt: new Date().toISOString() });
            }
            await refresh();
            setDone(true);
            toast.success(`Imported ${projects.length} projects into your cloud account`);
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Importing…' : done ? 'Projects imported' : 'Import local projects'}
      </Button>
    </section>
  );
}
