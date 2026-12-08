import type { Metadata } from 'next';
import { Providers } from '@/components/providers';
import '@fontsource-variable/geist';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'BriefReady — Clarity before code', template: '%s · BriefReady' },
  icons: { icon: '/icon.svg' },
  description:
    'Turn an idea into clear requirements and find developers with the experience to deliver.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
