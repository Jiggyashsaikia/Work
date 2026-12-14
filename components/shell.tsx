'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMobile } from '@/hooks/use-mobile';
import { useState } from 'react';
import { useTheme } from 'next-themes';
import {
  Layers2,
  LayoutDashboard,
  FolderKanban,
  Users,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Plus,
  Activity,
  LogOut,
  Menu,
  ShieldCheck,
} from 'lucide-react';
import { useWorkspace, api } from '@/hooks/use-workspace';
import { toast } from 'sonner';
const nav = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/freelancers', label: 'Freelancers', icon: Users },
  { href: '/activity', label: 'Activity', icon: Activity },
];
export function Logo() {
  return (
    <Link className="logo" href="/">
      <span className="logo-mark">
        <Layers2 size={21} />
      </span>
      BriefReady<span className="logo-dot">.</span>
    </Link>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { theme, setTheme } = useTheme(),
    [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false);
  const { user, demo, error, refresh, loading } = useWorkspace();
  const isMobile = useMobile();
  return (
    <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`} data-ready={!loading}>
      <aside
        onKeyDown={(e) => {
          if (e.key === 'Escape') setMobile(false);
        }}
        inert={isMobile && !mobile}
        aria-hidden={isMobile && !mobile}
        className={`sidebar ${mobile ? 'mobile-open' : ''}`}
      >
        <div className="sidebar-brand">
          <Logo />
          <button
            className="icon-button sidebar-collapse"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => {
              setCollapsed(!collapsed);
              setMobile(false);
            }}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <div className="workspace-label">
          <span className="workspace-avatar">{user?.name?.[0] || 'B'}</span>
          <span className="hide-collapsed">
            {user?.name || 'Personal workspace'}
            <small>{demo ? 'Demo workspace' : user ? 'Cloud workspace' : 'Guest workspace'}</small>
          </span>
        </div>
        <div className="nav-caption hide-collapsed">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav.map((n) => (
            <Link
              onClick={() => setMobile(false)}
              title={n.label}
              key={n.href}
              href={n.href}
              className={`nav-item ${path === n.href || (n.href === '/projects' && path.startsWith('/projects/')) ? 'active' : ''}`}
            >
              <n.icon size={18} />
              <span className="hide-collapsed">{n.label}</span>
              {n.href === '/projects' && <span className="nav-shortcut hide-collapsed">P</span>}
            </Link>
          ))}
          {user?.role === 'admin' && (
            <Link className="nav-item" href="/admin">
              <ShieldCheck size={18} />
              <span className="hide-collapsed">Administration</span>
            </Link>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip hide-collapsed">
            <span className="eyebrow">A clearer starting point</span>
            <p>Your next great project starts with a great brief.</p>
            <Link className="text-link" href="/projects/new">
              Create a project <Plus size={14} />
            </Link>
          </div>
          <Link className="nav-item" href="/settings">
            <Settings size={18} />
            <span className="hide-collapsed">Settings</span>
          </Link>
          <button
            className="nav-item theme-toggle"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <Sun size={18} className="dark-only" />
            <Moon size={18} className="light-only" />
            <span className="hide-collapsed">Switch theme</span>
          </button>
          <div className="account-row">
            <span className="account-avatar">{user?.name?.[0] || 'G'}</span>
            <span className="hide-collapsed">
              {user?.name || 'Guest account'}
              <small>{user?.role || 'Local demo'}</small>
            </span>
            {user ? (
              <button
                aria-label="Sign out"
                className="icon-button hide-collapsed"
                onClick={async () => {
                  try {
                    await api('/api/auth', 'POST', { action: 'logout' });
                    await refresh();
                    toast.success('Signed out');
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                <LogOut size={16} />
              </button>
            ) : (
              <Link className="text-link hide-collapsed" href="/auth">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </aside>
      {isMobile && mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-column" inert={isMobile && mobile}>
        <header className="topbar">
          <div>
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={20} />
            </button>
            <span className="breadcrumb">
              Workspace <span>/</span>{' '}
              <strong>
                {path.startsWith('/projects/new')
                  ? 'New project'
                  : path.startsWith('/projects/')
                    ? 'Project workspace'
                    : nav.find((n) => n.href === path)?.label || 'Settings'}
              </strong>
            </span>
          </div>
          <span className="mode-label">
            <span />
            {demo
              ? 'Demo mode - local storage'
              : user
                ? 'Cloud connected'
                : 'Guest - local storage'}
          </span>
        </header>
        {demo && (
          <div className="demo-banner demo-mode-banner">
            <span>Demonstration only - Fictional accounts - Data stays in this browser.</span>
            <Link href="/auth" className="text-link">
              Switch demo account
            </Link>
          </div>
        )}
        {error && (
          <div role="alert" className="error-banner">
            {error}
            <button onClick={() => void refresh()}>Retry</button>
          </div>
        )}
        <main className="main-content" id="main-content">
          {children}
        </main>
        <footer className="app-footer">
          <span>BriefReady — Clarity before code.</span>
          <span>From idea to the right developer.</span>
        </footer>
      </div>
    </div>
  );
}
