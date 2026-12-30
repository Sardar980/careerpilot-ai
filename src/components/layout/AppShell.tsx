import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  KanbanSquare,
  Sparkles,
  Mail,
  GraduationCap,
  UserCircle2,
  Settings,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  HelpCircle,
  ShieldCheck,
  CheckCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { BrandMark, BrandFooterStamp } from '@/components/ui/BrandMark';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/dataService';
import { toast } from 'sonner';

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/resumes', label: 'CV & Resume Lab', icon: FileText },
  { to: '/app/jobs', label: 'Job Discovery', icon: Briefcase },
  { to: '/app/applications', label: 'Applications', icon: KanbanSquare },
  { to: '/app/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/app/recruiter', label: 'Recruiter & Letters', icon: Mail },
  { to: '/app/interview', label: 'Interview & Learning', icon: GraduationCap },
  { to: '/app/profile', label: 'Career Profile', icon: UserCircle2 },
  { to: '/app/settings', label: 'Settings & Privacy', icon: Settings },
];

const MOBILE_TABS = [
  { to: '/app/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/app/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/app/resumes', label: 'CV Lab', icon: FileText },
  { to: '/app/applications', label: 'Tracker', icon: KanbanSquare },
  { to: '/app/assistant', label: 'AI', icon: Sparkles },
];

export function AppShell() {
  const { user, isDemoMode, signOut } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => listNotifications(user!.id),
    enabled: Boolean(user?.id),
    staleTime: 30_000,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out securely');
    navigate('/auth/login');
  };

  const handleMarkRead = async (id: string, actionUrl: string | null) => {
    if (!user) return;
    await markNotificationRead(user.id, id);
    queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
    setNotifOpen(false);
    if (actionUrl) navigate(actionUrl);
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.id);
    queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#081020] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-[#0B162C] text-slate-200 lg:flex dark:border-slate-800/80">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/app/dashboard">
            <BrandMark light />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary Navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 shadow-xs ring-1 ring-emerald-500/25'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3.5 space-y-2">
          <div className="flex items-center justify-between px-2 text-xs text-slate-400">
            <Link to="/help" className="inline-flex items-center gap-1.5 hover:text-white">
              <HelpCircle className="h-3.5 w-3.5" /> Help
            </Link>
            <Link to="/privacy" className="inline-flex items-center gap-1.5 hover:text-white">
              <ShieldCheck className="h-3.5 w-3.5" /> Privacy
            </Link>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
                <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-[#0B162C] text-slate-100 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <BrandMark light />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <div className="mt-4 border-t border-white/10 pt-3 flex flex-col gap-1">
                <Link
                  to="/help"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  <HelpCircle className="h-4 w-4" /> Help & Support
                </Link>
                <Link
                  to="/terms"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  <ShieldCheck className="h-4 w-4" /> Terms & Privacy
                </Link>
              </div>
            </nav>
            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/15"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800/80 dark:bg-[#0B162C]/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandMark />
            </div>
            {isDemoMode ? (
              <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Local Demo Mode (Browser Storage) —
                <Link to="/auth/signup" className="underline font-semibold hover:text-amber-800 dark:hover:text-amber-200">
                  Create Cloud Account
                </Link>
              </div>
            ) : (
              <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Supabase Cloud Synced
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#111E38]">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                      <span className="text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          You are all caught up.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleMarkRead(n.id, n.actionUrl)}
                            className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                              !n.isRead ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</span>
                              {!n.isRead && <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />}
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <Link
              to="/app/profile"
              className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B162C] text-[11px] font-bold text-emerald-400">
                {(user?.fullName || 'U').charAt(0).toUpperCase()}
              </div>
              <span className="max-w-32 truncate">{user?.fullName}</span>
            </Link>
          </div>
        </header>

        {/* Mobile Demo Banner */}
        {isDemoMode && (
          <div className="flex items-center justify-between gap-2 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 sm:hidden dark:text-amber-300">
            <span className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Local Demo Mode
            </span>
            <Link to="/auth/signup" className="font-semibold underline">
              Sign Up for Cloud
            </Link>
          </div>
        )}

        {/* Routed Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          <Outlet />
        </main>

        <footer className="hidden border-t border-slate-200/80 py-4 px-6 lg:block dark:border-slate-800/80">
          <div className="mx-auto flex max-w-7xl items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <BrandFooterStamp className="text-left" />
            <div className="flex items-center gap-4">
              <Link to="/help" className="hover:text-emerald-600">Help & Support</Link>
              <Link to="/terms" className="hover:text-emerald-600">Terms</Link>
              <Link to="/privacy" className="hover:text-emerald-600">Privacy</Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="safe-pb fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pt-2 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#0B162C]/95"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl px-3 py-1 text-[11px] font-medium transition ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
