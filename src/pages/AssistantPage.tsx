import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Copy,
  FileSearch,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { callAiAssistant, type AiAction, type AiAssistResponse } from '@/lib/apiClient';
import { getProfile, listResumes } from '@/lib/dataService';

const TOOLS: Array<{ id: AiAction; label: string; desc: string; icon: typeof Sparkles }> = [
  { id: 'analyze_cv', label: 'CV & Skill Gap Audit', desc: 'Suggest job titles, skill gaps, courses, and ATS fixes', icon: FileSearch },
  { id: 'match_job', label: 'JD Match Explainer', desc: 'Paste a job description to inspect honest fit & gaps', icon: Target },
  { id: 'improve_summary', label: 'Summary Refiner', desc: '3 executive variations strictly based on your real history', icon: Wand2 },
  { id: 'chat', label: 'Career Strategist Chat', desc: 'Ask targeted positioning, negotiation, or roadmap questions', icon: MessageSquare },
];

export function AssistantPage() {
  const { user } = useAuth();
  const userId = user!.id;

  const [mode, setMode] = useState<AiAction>('analyze_cv');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiAssistResponse | null>(null);

  const { data: profile } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId, user?.email, user?.fullName),
  });

  const { data: resumes = [] } = useQuery({
    queryKey: ['resumes', userId],
    queryFn: () => listResumes(userId),
  });

  const primaryResume = resumes.find((r) => r.isPrimary) || resumes[0] || null;

  const handleRun = async () => {
    if (mode === 'match_job' && !jobDescription.trim()) {
      toast.error('Paste a job description to evaluate compatibility');
      return;
    }
    if (mode === 'chat' && !prompt.trim()) {
      toast.error('Enter a question for the AI Career Assistant');
      return;
    }

    setLoading(true);
    try {
      const res = await callAiAssistant({
        action: mode,
        profile: profile ?? null,
        resumeText: primaryResume?.rawText,
        jobTitle,
        company,
        jobDescription,
        prompt,
      });
      setResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">AI Career Assistant</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Secure server-side career intelligence grounded strictly in your verified profile & CV—never fabricating qualifications.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> Zero-Fabrication Guardrails Active
        </div>
      </div>

      {/* Mode Selector */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOOLS.map(({ id, label, desc, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`rounded-2xl border p-4 text-left transition ${
              mode === id
                ? 'border-emerald-500 bg-[#0B162C] text-white shadow-md'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0F1B33] dark:text-slate-200'
            }`}
          >
            <Icon className={`h-5 w-5 ${mode === id ? 'text-emerald-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
            <p className="mt-2.5 text-sm font-bold">{label}</p>
            <p className={`mt-1 text-xs ${mode === id ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>{desc}</p>
          </button>
        ))}
      </div>

      {/* Input Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Active Context: <strong>{profile?.fullName || 'Your Profile'}</strong> • {profile?.skills.length || 0} verified skills •{' '}
            {primaryResume ? `CV: ${primaryResume.title}` : 'No CV uploaded yet'}
          </span>
        </div>

        {(mode === 'match_job' || mode === 'chat') && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Target Job Title (optional)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Target Company (optional)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
        )}

        {mode === 'match_job' && (
          <textarea
            rows={5}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here to compare honestly against your skills and CV..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
          />
        )}

        {mode === 'chat' && (
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask anything about your career roadmap, transitioning roles, positioning projects, or salary prep..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
          />
        )}

        <button
          type="button"
          onClick={handleRun}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Analyzing on Server…' : 'Run AI Career Analysis'}
        </button>
      </div>

      {/* Output */}
      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[#0B162C] px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-400">
                Engine: {result.engine} ({result.model})
              </span>
              {!result.llmConfigured && (
                <span className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  Built-In Grounded Mode
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(result.content);
                toast.success('Copied to clipboard');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Output
            </button>
          </div>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {result.content}
          </div>
          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-[#0B162C] dark:text-slate-400">
            {result.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}
