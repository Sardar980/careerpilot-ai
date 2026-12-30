import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Award,
  Bookmark,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FileText,
  Send,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import {
  calculateProfileCompleteness,
  getProfile,
  listActivityLogs,
  listApplications,
  listResumes,
  listSavedJobs,
} from '@/lib/dataService';
import { searchLiveJobs } from '@/lib/apiClient';
import { calculateJobMatch } from '@/lib/jobMatching';

const PIPELINE_COLORS: Record<string, string> = {
  saved: '#64748B',
  preparing: '#0EA5E9',
  applied: '#2563EB',
  interview: '#10B981',
  offer: '#059669',
  rejected: '#F43F5E',
  withdrawn: '#94A3B8',
};

export function DashboardPage() {
  const { user } = useAuth();
  const userId = user!.id;

  const { data: profile } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId, user?.email, user?.fullName),
  });

  const { data: resumes = [] } = useQuery({
    queryKey: ['resumes', userId],
    queryFn: () => listResumes(userId),
  });

  const { data: savedJobs = [] } = useQuery({
    queryKey: ['savedJobs', userId],
    queryFn: () => listSavedJobs(userId),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['applications', userId],
    queryFn: () => listApplications(userId),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['activities', userId],
    queryFn: () => listActivityLogs(userId),
  });

  const primaryQuery = profile?.preferredRoles?.[0] || profile?.skills?.[0] || 'software';

  const { data: liveJobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ['dashboard-jobs', primaryQuery],
    queryFn: () => searchLiveJobs({ query: primaryQuery, limit: 15, sort: 'relevance' }),
    staleTime: 5 * 60 * 1000,
  });

  const primaryResume = resumes.find((r) => r.isPrimary) || resumes[0] || null;
  const resumeScore = primaryResume ? Math.round((primaryResume.qualityScore + primaryResume.atsScore) / 2) : 0;

  const completeness = useMemo(() => calculateProfileCompleteness(profile ?? null), [profile]);

  const rankedJobs = useMemo(() => {
    const jobs = liveJobsData?.jobs ?? [];
    return jobs
      .map((job) => ({ job, match: calculateJobMatch(job, profile ?? null) }))
      .sort((a, b) => b.match.overallScore - a.match.overallScore);
  }, [liveJobsData, profile]);

  const strongMatchesCount = rankedJobs.filter((j) => j.match.overallScore >= 65).length;
  const appliedCount = applications.filter((a) => ['applied', 'interview', 'offer'].includes(a.status)).length;
  const interviewCount = applications.filter((a) => a.status === 'interview').length;
  const offerCount = applications.filter((a) => a.status === 'offer').length;

  const pipelineChartData = useMemo(() => {
    const stages = ['saved', 'preparing', 'applied', 'interview', 'offer', 'rejected'] as const;
    return stages.map((st) => ({
      stage: st.charAt(0).toUpperCase() + st.slice(1),
      key: st,
      count: applications.filter((a) => a.status === st).length,
    }));
  }, [applications]);

  const weeklyActivityData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const actCount = activities.filter((a) => a.createdAt.slice(0, 10) === iso).length;
      const appCount = applications.filter((a) => a.createdAt.slice(0, 10) === iso).length;
      return { day: label, actions: actCount + appCount };
    });
    return days;
  }, [activities, applications]);

  const upcomingFollowUps = useMemo(() => {
    return applications
      .filter((a) => a.followUpDate && !['rejected', 'withdrawn'].includes(a.status))
      .sort((a, b) => (a.followUpDate || '').localeCompare(b.followUpDate || ''))
      .slice(0, 4);
  }, [applications]);

  const suggestions = useMemo(() => {
    const list: Array<{ title: string; detail: string; to: string; cta: string }> = [];
    if (!primaryResume) {
      list.push({
        title: 'Upload your CV for ATS & Quality Scoring',
        detail: 'Parse PDF or DOCX resumes in private storage to unlock personalized skill-gap analysis.',
        to: '/app/resumes',
        cta: 'Open CV Lab',
      });
    } else if (primaryResume.recommendations.length > 0) {
      primaryResume.recommendations.slice(0, 2).forEach((rec) => {
        list.push({
          title: rec.title,
          detail: rec.detail,
          to: '/app/resumes',
          cta: 'Review Resume',
        });
      });
    }
    if (completeness.percent < 85) {
      list.push({
        title: `Complete your profile (${completeness.percent}%)`,
        detail: `Add: ${completeness.missingItems.slice(0, 3).join(', ')}.`,
        to: '/app/profile',
        cta: 'Update Profile',
      });
    }
    if (applications.length === 0) {
      list.push({
        title: 'Start tracking live opportunities',
        detail: 'Shortlist high-match roles from Job Discovery into your Kanban application pipeline.',
        to: '/app/jobs',
        cta: 'Explore Jobs',
      });
    }
    return list.slice(0, 4);
  }, [primaryResume, completeness, applications.length]);

  const kpis = [
    {
      label: 'Resume Score',
      value: primaryResume ? `${resumeScore}/100` : 'No CV',
      sub: primaryResume ? `ATS ${primaryResume.atsScore}%` : 'Upload PDF/DOCX',
      icon: FileText,
      to: '/app/resumes',
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Matching Jobs',
      value: jobsLoading ? '…' : String(strongMatchesCount || rankedJobs.length),
      sub: 'Live verified feeds',
      icon: Briefcase,
      to: '/app/jobs',
      accent: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Saved Jobs',
      value: String(savedJobs.length),
      sub: 'Bookmarked roles',
      icon: Bookmark,
      to: '/app/jobs',
      accent: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Applied',
      value: String(appliedCount),
      sub: `${applications.length} total tracked`,
      icon: Send,
      to: '/app/applications',
      accent: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Interviews',
      value: String(interviewCount),
      sub: 'Active interview stages',
      icon: CalendarClock,
      to: '/app/interview',
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Offers',
      value: String(offerCount),
      sub: 'Received offers',
      icon: Award,
      to: '/app/applications',
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            Welcome back, {(profile?.fullName || user?.fullName || 'Pilot').split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Your real-time career intelligence command center.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/app/resumes"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111E38] dark:text-slate-200"
          >
            <Upload className="h-4 w-4 text-emerald-500" /> Upload CV
          </Link>
          <Link
            to="/app/jobs"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162749] dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Briefcase className="h-4 w-4" /> Search Live Jobs
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map(({ label, value, sub, icon: Icon, to, accent }) => (
          <Link
            key={label}
            to={to}
            className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-emerald-500/40 hover:shadow-md dark:border-slate-800 dark:bg-[#0F1B33]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
            <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">{sub}</p>
          </Link>
        ))}
      </div>

      {/* Profile Completeness Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Career Profile Completeness — {completeness.percent}%
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {completeness.percent === 100
                ? 'Your profile is 100% complete for maximum job matching accuracy.'
                : `Next to complete: ${completeness.missingItems.slice(0, 3).join(' • ')}`}
            </p>
          </div>
          <Link
            to="/app/profile"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            Edit Profile <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${completeness.percent}%` }}
          />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Application Pipeline</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Breakdown across active hiring stages</p>
            </div>
            <Link to="/app/applications" className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
              Open Board
            </Link>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #334155',
                    backgroundColor: '#0B162C',
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {pipelineChartData.map((entry) => (
                    <Cell key={entry.key} fill={PIPELINE_COLORS[entry.key] || '#10B981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Weekly Career Activity</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Actions logged across the past 7 days</p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              7-Day Pulse
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivityData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #334155',
                    backgroundColor: '#0B162C',
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="actions" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommended Jobs & Suggestions */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Top Live Matched Jobs */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Top Recommended Live Jobs
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real external listings scored transparently against your profile
              </p>
            </div>
            <Link to="/app/jobs" className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
              View All
            </Link>
          </div>

          {jobsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
              ))}
            </div>
          ) : rankedJobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              No live listings returned yet. Open <Link to="/app/jobs" className="font-semibold text-emerald-600 underline">Job Discovery</Link> to customize filters.
            </div>
          ) : (
            <div className="space-y-3">
              {rankedJobs.slice(0, 4).map(({ job, match }) => (
                <div
                  key={job.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 transition hover:border-emerald-500/40 sm:flex-row sm:items-center dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">{job.title}</h3>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {job.providerLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {job.company} • {job.location} • {job.workMode}
                    </p>
                    {match.matchingSkills.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {match.matchingSkills.slice(0, 4).map((sk) => (
                          <span
                            key={sk}
                            className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {match.overallScore}%
                      </span>
                      <p className="text-[10px] text-slate-500">Match</p>
                    </div>
                    <a
                      href={job.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-[#0B162C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#162749] dark:bg-emerald-600"
                    >
                      View
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Career Suggestions + Activity */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0F1B33]">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Career Improvement Suggestions
              </h2>
            </div>
            <div className="space-y-3">
              {suggestions.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Everything looks sharp! Keep applying and tracking interviews.
                </div>
              ) : (
                suggestions.map((s) => (
                  <div key={s.title} className="rounded-xl bg-slate-50 p-3 dark:bg-[#0B162C]">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{s.title}</p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{s.detail}</p>
                    <Link to={s.to} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
                      {s.cta} <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0F1B33]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Activity & Reminders
            </h2>
            {upcomingFollowUps.length > 0 && (
              <div className="mt-3 space-y-2">
                {upcomingFollowUps.map((app) => (
                  <Link
                    key={app.id}
                    to="/app/applications"
                    className="flex items-center justify-between rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
                  >
                    <span className="truncate font-semibold">
                      Follow-up: {app.jobTitle} ({app.company})
                    </span>
                    <span className="font-mono shrink-0">{app.followUpDate}</span>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-3 space-y-2.5">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-500">Your career actions will appear here automatically.</p>
              ) : (
                activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{act.title}</p>
                      {act.detail && <p className="truncate text-slate-500 dark:text-slate-400">{act.detail}</p>}
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
