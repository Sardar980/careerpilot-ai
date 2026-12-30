import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  CheckSquare,
  Copy,
  ExternalLink,
  GraduationCap,
  Loader2,
  Sparkles,
  Square,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { callAiAssistant } from '@/lib/apiClient';
import { getProfile, listApplications, listResumes } from '@/lib/dataService';

const LEARNING_TRACKS = [
  {
    skill: 'TypeScript',
    title: 'TypeScript Production Patterns',
    provider: 'Microsoft Learn',
    duration: '6 hrs',
    url: 'https://learn.microsoft.com/en-us/training/paths/build-javascript-applications-typescript/',
  },
  {
    skill: 'AWS',
    title: 'AWS Cloud Practitioner & Solutions Architect Prep',
    provider: 'AWS Skill Builder',
    duration: '12 hrs',
    url: 'https://explore.skillbuilder.aws/',
  },
  {
    skill: 'Docker',
    title: 'Introduction to Containers & Kubernetes (LFS158)',
    provider: 'Linux Foundation',
    duration: '10 hrs',
    url: 'https://training.linuxfoundation.org/training/introduction-to-kubernetes/',
  },
  {
    skill: 'SQL',
    title: 'PostgreSQL Query Optimization & Schema Design',
    provider: 'PostgreSQL Official Docs',
    duration: '8 hrs',
    url: 'https://www.postgresql.org/docs/current/',
  },
  {
    skill: 'Machine Learning',
    title: 'Machine Learning Specialization',
    provider: 'DeepLearning.AI / Coursera',
    duration: '3 weeks',
    url: 'https://www.coursera.org/specializations/machine-learning-introduction',
  },
  {
    skill: 'Testing',
    title: 'Modern End-to-End & Component Testing',
    provider: 'Playwright & Testing Library',
    duration: '5 hrs',
    url: 'https://playwright.dev/docs/intro',
  },
];

const DEFAULT_CHECKLIST = [
  'Prepare 60-second career elevator pitch aligned with verified CV history',
  'Draft 4 quantified STAR stories (ownership, conflict, failure recovery, technical win)',
  'Research company business model, product roadmap, and recent news',
  'Review core architecture & domain fundamentals for target role',
  'Prepare 3 thoughtful questions for the hiring manager and engineering panel',
];

export function InterviewPage() {
  const { user } = useAuth();
  const userId = user!.id;

  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [planOutput, setPlanOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const { data: profile } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId, user?.email, user?.fullName),
  });

  const { data: resumes = [] } = useQuery({
    queryKey: ['resumes', userId],
    queryFn: () => listResumes(userId),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['applications', userId],
    queryFn: () => listApplications(userId),
  });

  const primaryResume = resumes.find((r) => r.isPrimary) || resumes[0] || null;
  const userSkillsLower = new Set((profile?.skills ?? []).map((s) => s.toLowerCase()));
  const prioritizedCourses = [...LEARNING_TRACKS].sort((a, b) => {
    const aMissing = !userSkillsLower.has(a.skill.toLowerCase()) ? 0 : 1;
    const bMissing = !userSkillsLower.has(b.skill.toLowerCase()) ? 0 : 1;
    return aMissing - bMissing;
  });

  const handleGeneratePlan = async () => {
    if (!jobTitle.trim()) {
      toast.error('Enter the target role to generate interview preparation questions');
      return;
    }
    setLoading(true);
    try {
      const res = await callAiAssistant({
        action: 'interview_prep',
        profile: profile ?? null,
        resumeText: primaryResume?.rawText,
        jobTitle,
        company,
        jobDescription,
      });
      setPlanOutput(res.content);
      toast.success('Interview prep kit generated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate prep kit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          Interview Prep & Learning Roadmap
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Generate role-specific interview question packs, track readiness checklists, and close skill gaps with curated learning paths.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Prep Generator */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-500" />
            <h2 className="font-display text-lg font-bold">AI Interview Preparation Studio</h2>
          </div>

          {applications.length > 0 && (
            <div>
              <label className="text-xs font-semibold text-slate-500">Load from Active Application</label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const app = applications.find((a) => a.id === e.target.value);
                  if (app) {
                    setJobTitle(app.jobTitle);
                    setCompany(app.company);
                  }
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="">Choose an application…</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.status.toUpperCase()}] {a.jobTitle} — {a.company}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Target Role (e.g., Full-Stack Engineer)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company Name (optional)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>

          <textarea
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste job description or interview round focus (optional)..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
          />

          <button
            type="button"
            onClick={handleGeneratePlan}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Questions & 5-Day Study Plan
          </button>

          {planOutput && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-800 dark:bg-[#0B162C]">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(planOutput);
                    toast.success('Interview prep plan copied');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Plan
                </button>
              </div>
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {planOutput}
              </div>
            </div>
          )}
        </div>

        {/* Checklist & Curated Courses */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-[#0F1B33]">
            <h2 className="font-display text-base font-bold">Interview Readiness Checklist</h2>
            <div className="space-y-2">
              {DEFAULT_CHECKLIST.map((item, idx) => {
                const done = Boolean(checked[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setChecked({ ...checked, [idx]: !done })}
                    className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left text-xs transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    {done ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span className={done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}>
                      {item}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-[#0F1B33]">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-500" />
              <h2 className="font-display text-base font-bold">Recommended Skill-Gap Courses</h2>
            </div>
            <div className="space-y-2.5">
              {prioritizedCourses.map((c) => {
                const isGap = !userSkillsLower.has(c.skill.toLowerCase());
                return (
                  <a
                    key={c.title}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-emerald-500/50 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">{c.title}</span>
                        {isGap && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                            Gap: {c.skill}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {c.provider} • {c.duration}
                      </p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
