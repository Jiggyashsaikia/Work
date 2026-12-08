'use client';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';
import { WorkspaceProvider } from '@/hooks/use-workspace';
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <WorkspaceProvider>{children}</WorkspaceProvider>
      <Toaster theme="system" richColors position="bottom-right" />
    </ThemeProvider>
  );
}
