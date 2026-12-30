import { Link } from 'react-router-dom';
import { ArrowLeft, HelpCircle, Lock, Mail, Scale, ShieldCheck } from 'lucide-react';
import { BrandMark, BrandFooterStamp } from '@/components/ui/BrandMark';

function StaticLayout({ title, icon: Icon, children }: { title: string; icon: typeof HelpCircle; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#081020] dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B162C]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <Link to="/"><BrandMark /></Link>
          <Link to="/app/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to App
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-6 dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-emerald-400">
              <Icon className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-extrabold">{title}</h1>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{children}</div>
        </div>
        <BrandFooterStamp className="mt-8" />
      </main>
    </div>
  );
}

export function HelpPage() {
  return (
    <StaticLayout title="Help & Support" icon={HelpCircle}>
      <p>
        Welcome to <strong>CAREERPILOT AI</strong>, built by <strong>Sardar Mobeen • Mobeen Digital Solutions</strong>.
      </p>
      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
      <div className="space-y-3">
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-[#0B162C]">
          <p className="font-bold">Are my uploaded CVs public?</p>
          <p className="mt-1 text-xs">No. All uploaded PDF and DOCX resumes are stored in a private Supabase Storage bucket (<code>cp-resumes</code>) protected by per-user Row Level Security policies. Previews use short-lived signed URLs.</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-[#0B162C]">
          <p className="font-bold">Where do job listings come from?</p>
          <p className="mt-1 text-xs">CAREERPILOT AI integrates legitimate public job APIs including Remotive, Arbeitnow, and Jobicy, plus optional server-configured adapters for Adzuna and JSearch. Every listing displays its exact live source.</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-[#0B162C]">
          <p className="font-bold">Does the AI invent experience or automatically send emails?</p>
          <p className="mt-1 text-xs">Never. Both our server-side LLM integration and built-in Career Intelligence Engine strictly use your verified profile data, and recruiter emails always require your explicit review before sending from your own email client.</p>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs">
        <Mail className="h-4 w-4 text-emerald-500 shrink-0" />
        <span>Need assistance? Reach Mobeen Digital Solutions support via your GitHub repository issue tracker or account settings.</span>
      </div>
    </StaticLayout>
  );
}

export function PrivacyPage() {
  return (
    <StaticLayout title="Privacy Policy" icon={Lock}>
      <p><strong>Effective Date:</strong> December 2026 • Mobeen Digital Solutions</p>
      <p>
        CAREERPILOT AI is engineered with privacy-by-default architecture. Your personal profile, resumes, cover letters, saved jobs, and application records are isolated per authenticated user via PostgreSQL Row Level Security (RLS).
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li><strong>Private CV Storage:</strong> Uploaded files are stored under your unique user ID path in a non-public bucket and are never indexed publicly.</li>
        <li><strong>Server-Side AI Keys:</strong> Any configured LLM API keys remain strictly on the server and are never exposed to browser code.</li>
        <li><strong>Full Data Portability & Deletion:</strong> You can export a complete JSON copy of your data or permanently delete your account and stored files anytime from Settings.</li>
        <li><strong>Local Demo Mode:</strong> When exploring without a cloud account, demo data stays strictly inside your local browser storage.</li>
      </ul>
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <ShieldCheck className="h-4 w-4" /> Protected by Supabase Auth & Row Level Security
      </div>
    </StaticLayout>
  );
}

export function TermsPage() {
  return (
    <StaticLayout title="Terms of Service" icon={Scale}>
      <p><strong>Effective Date:</strong> December 2026 • Mobeen Digital Solutions</p>
      <p>
        By creating an account or using CAREERPILOT AI, you agree to use the platform lawfully and maintain accurate, truthful career information in your resumes, cover letters, and employer outreach.
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li>External job listings belong to their respective employers and public API providers; always verify final role terms on the official employer application page.</li>
        <li>AI-assisted career analyses, cover letters, and interview preparation plans are advisory drafts—you remain responsible for reviewing and approving all materials before submission.</li>
        <li>Automated scraping, abuse of third-party APIs, or unauthorized access attempts are strictly prohibited.</li>
      </ul>
    </StaticLayout>
  );
}
