import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AudioWaveform,
  LayoutDashboard,
  Library,
  PlusCircle,
  Monitor,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ConfirmDialog } from '@/components/ui';

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/sounds', label: 'Sound Library', icon: Library, end: false },
  { to: '/dashboard/add-sound', label: 'Add Sound', icon: PlusCircle, end: false },
  { to: '/dashboard/agent', label: 'Desktop Agent', icon: Monitor, end: false },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings, end: false },
];

export default function DashboardLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const email = user?.email || '';
  const metaName = (user?.user_metadata?.full_name || '').trim();
  const fullName =
    metaName && metaName.toLowerCase() !== 'admin'
      ? metaName
      : email.split('@')[0] || 'User';
  const initials = fullName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = async () => {
    await signOut();
    setLogoutOpen(false);
    navigate('/');
  };

  return (
    <div className="relative min-h-screen bg-bg-primary text-text-primary flex flex-col overflow-x-clip">
      {/* Ambient Atmospheric Backdrop Orbs for Realistic Glass Refraction */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-[120px] opacity-80"
          style={{
            background: 'radial-gradient(circle, rgba(200, 29, 59, 0.24) 0%, transparent 68%)',
          }}
        />
        <div
          className="absolute top-12 right-[-6%] w-[460px] h-[460px] rounded-full blur-[130px] opacity-75"
          style={{
            background: 'radial-gradient(circle, rgba(212, 175, 55, 0.14) 0%, transparent 68%)',
          }}
        />
        <div
          className="absolute bottom-[-140px] left-1/3 w-[640px] h-[420px] rounded-full blur-[140px] opacity-70"
          style={{
            background: 'radial-gradient(ellipse, rgba(138, 16, 44, 0.22) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Top Horizontal Frosted Glass Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 glass-nav">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-hover"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <NavLink to="/dashboard" className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-accent-primary/15 border border-accent-primary/30 flex items-center justify-center text-accent-primary">
                <AudioWaveform className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-text-primary tracking-tight">EchoSense</span>
            </NavLink>
          </div>

          {/* Center: Horizontal Tab Navigation with Active Bottom Underline */}
          <nav className="hidden lg:flex items-center h-full gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative h-full px-3.5 flex items-center text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-accent-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-accent-primary after:rounded-full'
                      : 'text-text-secondary hover:text-text-primary'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: User Profile & Sign Out */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-accent-primary flex items-center justify-center text-white text-xs font-semibold">
                {initials || 'ES'}
              </div>
              <div className="hidden xl:block text-left leading-tight">
                <p className="text-xs font-semibold text-text-primary truncate max-w-[120px]">
                  {fullName}
                </p>
                <p className="text-[11px] text-text-muted truncate max-w-[140px]">{email}</p>
              </div>
            </div>
            <button
              onClick={() => setLogoutOpen(true)}
              className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-50 bg-bg-sidebar border-r border-border flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent-primary/15 border border-accent-primary/30 flex items-center justify-center text-accent-primary">
                  <AudioWaveform className="w-5 h-5" />
                </div>
                <span className="font-bold text-lg text-text-primary tracking-tight">
                  EchoSense
                </span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="text-text-muted hover:text-text-primary p-1 rounded-lg"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-accent-primary/10 text-accent-primary border-l-2 border-accent-primary'
                          : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>

      <ConfirmDialog
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Sign out"
        message="Are you sure you want to sign out of EchoSense?"
        confirmLabel="Sign out"
        variant="primary"
      />
    </div>
  );
}
