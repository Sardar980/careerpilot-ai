import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileSearch,
  KanbanSquare,
  Lock,
  Mail,
  Shield,
  Smartphone,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { BrandMark, BrandFooterStamp } from '@/components/ui/BrandMark';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';

const CAPABILITIES = [
  {
    icon: FileSearch,
    title: 'Private CV & ATS Resume Lab',
    desc: 'Upload PDF or DOCX resumes into private user-scoped storage. Parse skills, experience, education, ATS scores, and export polished PDFs.',
  },
  {
    icon: Briefcase,
    title: 'Live Multi-Provider Job Engine',
    desc: 'Discover real listings from Remotive, Arbeitnow, Jobicy, and optional Adzuna/JSearch adapters—never fake listings dressed as live jobs.',
  },
  {
    icon: Sparkles,
    title: 'Grounded AI Career Assistant',
    desc: 'Analyze CVs, explain job match scores, generate tailored cover letters, recruiter emails, and 5-day interview plans without fabricating experience.',
  },
  {
    icon: KanbanSquare,
    title: 'Full Pipeline Application Tracker',
    desc: 'Manage every stage from Saved to Offer in Kanban or Table views with follow-up reminders, recruiter details, history logs, and CSV export.',
  },
  {
    icon: Mail,
    title: 'Recruiter Outreach Workbench',
    desc: 'Draft executive application emails, follow-ups, and thank-you notes with one-click copy and mailto integration—always requiring your approval.',
  },
  {
    icon: Smartphone,
    title: 'Mobile-First PWA & Android Ready',
    desc: 'Responsive safe-area mobile layout, installable Progressive Web App, and Capacitor Android packaging targeting modern Android releases.',
  },
];

export function LandingPage() {
  const { user, enterDemoMode } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleDemo = () => {
    enterDemoMode();
    navigate('/app/dashboard');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#081020] dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B162C]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>
            {user ? (
              <Link
                to="/app/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
              >
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B162C] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162749] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0B162C] text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-emerald-400">
              Enterprise Career Intelligence Platform
            </p>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Navigate every career move with verified AI precision.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              CAREERPILOT AI unites private CV parsing, transparent ATS compatibility scoring, real-time multi-provider job discovery, tailored recruiter outreach, and end-to-end application tracking in one secure SaaS workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/auth/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-[#06131A] shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                Create Free Cloud Account <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Try Local Demo Mode
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Supabase Auth & Row Level Security
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-emerald-400" /> Private Encrypted CV Storage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-emerald-400" /> Zero Fabricated Qualifications
              </span>
            </div>
          </div>

          {/* Executive Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#111E38] p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-400">Live Platform Architecture</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-white">Career Command Overview</p>
                </div>
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                  Production Ready
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#0B162C] p-4 border border-white/5">
                  <p className="text-xs text-slate-400">CV & ATS Engine</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">PDF + DOCX</p>
                  <p className="mt-1 text-[11px] text-slate-400">Private per-user storage</p>
                </div>
                <div className="rounded-xl bg-[#0B162C] p-4 border border-white/5">
                  <p className="text-xs text-slate-400">Live Job Sources</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white">3–5 APIs</p>
                  <p className="mt-1 text-[11px] text-slate-400">Remotive, Arbeitnow, Jobicy+</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  { label: 'Transparent Match Score Breakdown', status: 'Skills · Exp · Edu · Salary' },
                  { label: 'Application Kanban & Table Pipeline', status: '7 Tracked Stages' },
                  { label: 'Server-Side AI Career Strategist', status: 'Keys Protected Server-Side' },
                  { label: 'PWA + Capacitor Android Support', status: 'Mobile-First UI' },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl bg-[#0B162C]/80 px-3.5 py-2.5 text-xs border border-white/5"
                  >
                    <span className="font-medium text-slate-200">{row.label}</span>
                    <span className="font-mono text-[11px] text-emerald-400">{row.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-emerald-600 dark:text-emerald-400">
            Complete Career Suite
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Every workflow engineered for serious candidates.
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Built with strict security boundaries, transparent matching logic, and zero placeholder screens.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition hover:border-slate-300 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-[#0F1B33] dark:hover:border-slate-700"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B162C] text-emerald-400 dark:bg-emerald-500/15">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-[#060D1A]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <BrandMark />
          <BrandFooterStamp />
          <div className="flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Link to="/help" className="hover:text-emerald-600">Help & Support</Link>
            <Link to="/terms" className="hover:text-emerald-600">Terms of Service</Link>
            <Link to="/privacy" className="hover:text-emerald-600">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
