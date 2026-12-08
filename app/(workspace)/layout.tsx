import { Shell } from '@/components/shell';
// Guest requirements are public; cloud APIs enforce identity and RLS.
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
