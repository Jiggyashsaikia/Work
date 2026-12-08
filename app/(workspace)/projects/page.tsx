import Link from 'next/link';
import { Plus } from 'lucide-react';
import { ProjectList } from '@/components/dashboard/project-list';
import { Button } from '@/components/ui/button';
export default function Projects() {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">FROM IDEA TO DELIVERY</div>
          <h1>Projects</h1>
          <p>Give every project a clear starting point.</p>
        </div>
        <Button asChild>
          <Link href="/projects/new">
            <Plus size={16} />
            New project
          </Link>
        </Button>
      </div>
      <ProjectList />
    </>
  );
}
