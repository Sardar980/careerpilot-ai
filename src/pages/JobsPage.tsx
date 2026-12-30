import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Filter,
  Loader2,
  MapPin,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { searchLiveJobs } from '@/lib/apiClient';
import { calculateJobMatch } from '@/lib/jobMatching';
import {
  createApplication,
  createSavedSearch,
  deleteSavedSearch,
  getProfile,
  listSavedJobs,
  listSavedSearches,
  removeSavedJob,
  saveJobForUser,
  toggleSavedSearchAlert,
} from '@/lib/dataService';
import type { JobListing, JobSearchFilters } from '@/types/career';

export function JobsPage() {
  const { user } = useAuth();
  const userId = user!.id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'discover' | 'saved' | 'alerts'>('discover');
  const [filters, setFilters] = useState<JobSearchFilters>({
    query: '',
    title: '',
    country: '',
    city: '',
    workMode: 'all',
    employmentType: 'all',
    experienceLevel: 'all',
    salaryMin: undefined,
    company: '',
    datePosted: 'all',
    provider: 'all',
    sort: 'relevance',
    limit: 60,
  });
  const [submittedFilters, setSubmittedFilters] = useState<JobSearchFilters>(filters);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [saveSearchName, setSaveSearchName] = useState('');

  const { data: profile } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId, user?.email, user?.fullName),
  });

  const { data: savedJobs = [] } = useQuery({
    queryKey: ['savedJobs', userId],
    queryFn: () => listSavedJobs(userId),
  });

  const { data: savedSearches = [] } = useQuery({
    queryKey: ['savedSearches', userId],
    queryFn: () => listSavedSearches(userId),
  });

  const { data: searchResult, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['live-jobs', submittedFilters],
    queryFn: () => searchLiveJobs(submittedFilters),
    staleTime: 3 * 60 * 1000,
  });

  const savedKeys = useMemo(
    () => new Set(savedJobs.map((s) => `${s.provider}::${s.jobExternalId}`)),
    [savedJobs]
  );

  const scoredJobs = useMemo(() => {
    const raw = tab === 'saved' ? savedJobs.map((s) => s.jobSnapshot) : searchResult?.jobs ?? [];
    const list = raw.map((job) => ({ job, match: calculateJobMatch(job, profile ?? null) }));
    if (submittedFilters.sort === 'relevance') {
      list.sort((a, b) => b.match.overallScore - a.match.overallScore);
    }
    return list;
  }, [tab, savedJobs, searchResult, profile, submittedFilters.sort]);

  const handleToggleSave = async (job: JobListing, score: number) => {
    const key = `${job.provider}::${job.externalId}`;
    if (savedKeys.has(key)) {
      await removeSavedJob(userId, job.provider, job.externalId);
      toast.info('Removed from saved jobs');
    } else {
      await saveJobForUser(userId, job, score);
      toast.success('Job saved to your bookmarks');
    }
    queryClient.invalidateQueries({ queryKey: ['savedJobs', userId] });
  };

  const handleTrackApplication = async (job: JobListing, score: number) => {
    await createApplication(userId, {
      jobTitle: job.title,
      company: job.company,
      companyUrl: job.companyUrl || '',
      location: job.location,
      workMode: job.workMode,
      salaryRange:
        job.salaryText ||
        (job.salaryMin ? `${job.salaryCurrency} ${job.salaryMin.toLocaleString()}${job.salaryMax ? ` - ${job.salaryMax.toLocaleString()}` : ''}` : ''),
      applyUrl: job.applyUrl,
      provider: job.providerLabel,
      status: 'preparing',
      recruiterEmail: job.recruiterEmail || '',
      matchScore: score,
      notes: `Tracked from ${job.providerLabel} live feed.`,
    });
    queryClient.invalidateQueries({ queryKey: ['applications', userId] });
    toast.success(`Added ${job.title} to your Application Tracker`);
  };

  const handleSaveCurrentSearch = async () => {
    const name = saveSearchName.trim() || [filters.title, filters.query, filters.workMode !== 'all' ? filters.workMode : ''].filter(Boolean).join(' • ') || 'Custom Job Alert';
    await createSavedSearch(userId, name, filters, 'daily');
    setSaveSearchName('');
    queryClient.invalidateQueries({ queryKey: ['savedSearches', userId] });
    toast.success('Saved search & daily job alert enabled');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Live Job Discovery</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real job postings aggregated via official public APIs with transparent profile compatibility scoring.
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0F1B33]">
          {[
            { id: 'discover', label: `Discover (${searchResult?.total ?? 0})` },
            { id: 'saved', label: `Saved (${savedJobs.length})` },
            { id: 'alerts', label: `Alerts (${savedSearches.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-[#0B162C] text-white dark:bg-emerald-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Provider Attribution Bar */}
      {searchResult?.providers && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500">Live Providers:</span>
          {searchResult.providers.map((p) => (
            <span
              key={p.id}
              title={p.note || ''}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${
                p.status === 'live'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : p.status === 'unconfigured'
                  ? 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  p.status === 'live' ? 'bg-emerald-500' : p.status === 'unconfigured' ? 'bg-slate-400' : 'bg-rose-500'
                }`}
              />
              {p.label}: {p.status === 'live' ? `${p.count} live` : p.status}
            </span>
          ))}
        </div>
      )}

      {/* Search & Filter Panel */}
      {tab === 'discover' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedFilters({ ...filters });
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs dark:border-slate-800 dark:bg-[#0F1B33]"
        >
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={filters.query || ''}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                placeholder="Keywords or skills (e.g., React, Python, DevOps)"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
              />
            </div>
            <div className="md:col-span-3">
              <input
                value={filters.title || ''}
                onChange={(e) => setFilters({ ...filters, title: e.target.value })}
                placeholder="Job title (e.g., Engineer, Designer)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={filters.workMode || 'all'}
                onChange={(e) => setFilters({ ...filters, workMode: e.target.value as JobSearchFilters['workMode'] })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="all">All Work Modes</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
            </div>
            <div className="flex gap-2 md:col-span-3">
              <button
                type="submit"
                disabled={isFetching}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Search
              </button>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Filter className="h-4 w-4" />
                Filters
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
              <input
                value={filters.country || ''}
                onChange={(e) => setFilters({ ...filters, country: e.target.value })}
                placeholder="Country (e.g., Germany, USA, UK)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <input
                value={filters.city || ''}
                onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                placeholder="City (e.g., Berlin, London)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <input
                value={filters.company || ''}
                onChange={(e) => setFilters({ ...filters, company: e.target.value })}
                placeholder="Company filter"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <input
                type="number"
                value={filters.salaryMin ?? ''}
                onChange={(e) => setFilters({ ...filters, salaryMin: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Min Annual Salary (e.g., 70000)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <select
                value={filters.employmentType || 'all'}
                onChange={(e) => setFilters({ ...filters, employmentType: e.target.value as JobSearchFilters['employmentType'] })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="all">All Employment Types</option>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
              <select
                value={filters.experienceLevel || 'all'}
                onChange={(e) => setFilters({ ...filters, experienceLevel: e.target.value as JobSearchFilters['experienceLevel'] })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="all">All Experience Levels</option>
                <option value="entry">Entry-level / Junior</option>
                <option value="mid">Mid-level</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead / Staff</option>
              </select>
              <select
                value={filters.datePosted || 'all'}
                onChange={(e) => setFilters({ ...filters, datePosted: e.target.value as JobSearchFilters['datePosted'] })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="all">Any Date Posted</option>
                <option value="24h">Past 24 Hours</option>
                <option value="7d">Past 7 Days</option>
                <option value="30d">Past 30 Days</option>
              </select>
              <select
                value={filters.sort || 'relevance'}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value as 'relevance' | 'date' })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="relevance">Sort: Best Match / Relevance</option>
                <option value="date">Sort: Most Recent</option>
              </select>

              <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-2 pt-2">
                <input
                  value={saveSearchName}
                  onChange={(e) => setSaveSearchName(e.target.value)}
                  placeholder="Name this search to save as an alert..."
                  className="flex-1 min-w-52 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrentSearch}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B162C] px-3.5 py-2 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  <Bell className="h-3.5 w-3.5 text-emerald-400" /> Save Search Alert
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Alerts Tab */}
      {tab === 'alerts' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F1B33]">
          <h2 className="font-display text-lg font-bold">Saved Searches & Job Alerts</h2>
          {savedSearches.length === 0 ? (
            <p className="text-sm text-slate-500">
              No saved searches yet. Use the Filters drawer in Discover to save any filter combination as a daily alert.
            </p>
          ) : (
            <div className="space-y-3">
              {savedSearches.map((ss) => (
                <div key={ss.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800">
                  <div>
                    <p className="text-sm font-bold">{ss.name}</p>
                    <p className="text-xs text-slate-500">
                      Frequency: {ss.alertFrequency} • Filters: {JSON.stringify(ss.filters)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFilters({ ...filters, ...ss.filters });
                        setSubmittedFilters({ ...filters, ...ss.filters });
                        setTab('discover');
                      }}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Run Search
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleSavedSearchAlert(userId, ss.id, !ss.alertEnabled);
                        queryClient.invalidateQueries({ queryKey: ['savedSearches', userId] });
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        ss.alertEnabled ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                      }`}
                    >
                      {ss.alertEnabled ? 'Alert ON' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSavedSearch(userId, ss.id);
                        queryClient.invalidateQueries({ queryKey: ['savedSearches', userId] });
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Jobs Results */
        <div className="space-y-4">
          {error && tab === 'discover' && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              <p className="font-semibold">Live job feed request failed: {error instanceof Error ? error.message : 'Network error'}</p>
              <button type="button" onClick={() => refetch()} className="mt-2 underline font-semibold">
                Retry Live Providers
              </button>
            </div>
          )}

          {isLoading && tab === 'discover' ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-36 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
              ))}
            </div>
          ) : scoredJobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-[#0F1B33]">
              <Briefcase className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-display text-base font-bold">
                {tab === 'saved' ? 'No saved jobs yet' : 'No live listings matched these exact filters'}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {tab === 'saved'
                  ? 'Bookmark roles in Discover to compare match breakdowns side-by-side.'
                  : 'Try broadening your keyword, city, or salary filters.'}
              </p>
            </div>
          ) : (
            scoredJobs.map(({ job, match }) => {
              const isSaved = savedKeys.has(`${job.provider}::${job.externalId}`);
              const expanded = expandedJobId === job.id;
              return (
                <article
                  key={job.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-500/40 dark:border-slate-800 dark:bg-[#0F1B33]"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{job.title}</h2>
                        <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                          Live • {job.providerLabel}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {job.workMode}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {job.employmentType}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                          <Building2 className="h-3.5 w-3.5" /> {job.company}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {job.location}
                        </span>
                        {job.salaryText && <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{job.salaryText}</span>}
                        <span>Posted {new Date(job.postedAt).toLocaleDateString()}</span>
                      </div>

                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {job.descriptionSnippet}
                      </p>

                      {/* Skills preview */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {match.matchingSkills.slice(0, 5).map((sk) => (
                          <span key={sk} className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> {sk}
                          </span>
                        ))}
                        {match.missingSkills.slice(0, 4).map((sk) => (
                          <span key={sk} className="rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            Gap: {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Score & Actions */}
                    <div className="flex shrink-0 flex-row items-center justify-between gap-3 lg:flex-col lg:items-end">
                      <div className="rounded-xl bg-[#0B162C] px-4 py-2 text-center text-white">
                        <div className="font-mono text-2xl font-bold text-emerald-400">{match.overallScore}%</div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-300">Match Score</div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSave(job, match.overallScore)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          {isSaved ? <BookmarkCheck className="h-3.5 w-3.5 text-emerald-500" /> : <Bookmark className="h-3.5 w-3.5" />}
                          {isSaved ? 'Saved' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTrackApplication(job, match.overallScore)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <PlusCircle className="h-3.5 w-3.5 text-emerald-500" /> Track
                        </button>
                        <a
                          href={job.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          Apply <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Transparent Match Breakdown */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setExpandedJobId(expanded ? null : job.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      {expanded ? 'Hide Match Explanation' : 'Inspect Transparent Match Score Breakdown'}
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300"
                      >
                        Full Description
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/app/recruiter', {
                            state: { jobTitle: job.title, company: job.company, jobDescription: job.description, recruiterEmail: job.recruiterEmail },
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-emerald-600 dark:text-slate-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-emerald-500" /> Tailor Cover Letter
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-4 grid gap-4 rounded-xl bg-slate-50 p-4 text-xs md:grid-cols-2 dark:bg-[#0B162C]">
                      <div className="space-y-2">
                        <p className="font-bold uppercase tracking-wider text-slate-500">Compatibility Dimensions</p>
                        <div className="space-y-1.5">
                          <p><strong>Skills ({match.skillsScore}%):</strong> {match.matchingSkills.length} matched, {match.missingSkills.length} missing</p>
                          <p><strong>Experience ({match.experienceScore}%):</strong> {match.experienceCompatibility}</p>
                          <p><strong>Education ({match.educationScore}%):</strong> {match.educationCompatibility}</p>
                          <p><strong>Location ({match.locationScore}%):</strong> {match.locationCompatibility}</p>
                          <p><strong>Salary ({match.salaryScore}%):</strong> {match.salaryCompatibility}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="font-bold uppercase tracking-wider text-slate-500">Recommendation Reasons & Improvements</p>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {match.reasons.map((r) => <li key={r}>{r}</li>)}
                        </ul>
                        <p className="pt-1 font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">How to Improve Fit</p>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {match.improvements.map((imp) => <li key={imp}>{imp}</li>)}
                        </ul>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Full Job Details Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#0F1B33]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Live Source: {selectedJob.providerLabel}
                </span>
                <h2 className="mt-2 font-display text-xl font-bold">{selectedJob.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {selectedJob.company} • {selectedJob.location} • {selectedJob.workMode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold dark:border-slate-700"
              >
                Close
              </button>
            </div>
            <div className="mt-4 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {selectedJob.description}
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <a
                href={selectedJob.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Open Official Application Link <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
