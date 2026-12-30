import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Copy,
  FileText,
  Loader2,
  Mail,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { callAiAssistant } from '@/lib/apiClient';
import {
  deleteCoverLetter,
  getProfile,
  listApplications,
  listCoverLetters,
  listResumes,
  saveCoverLetter,
} from '@/lib/dataService';

const EMAIL_TEMPLATES = [
  {
    id: 'tpl-app',
    name: 'Direct Application Follow-Up',
    type: 'follow_up' as const,
    body: `Subject: Following up on [Role] Application — [Your Name]\n\nDear [Recruiter Name],\n\nI hope your week is going well. I recently applied for the [Role] position at [Company] and wanted to express my strong interest in contributing to your team.\n\nPlease let me know if any additional portfolio links or details would be helpful.\n\nBest regards,\n[Your Name]`,
  },
  {
    id: 'tpl-cold',
    name: 'Executive Cold Outreach',
    type: 'cold_outreach' as const,
    body: `Subject: Exploring [Role] Opportunities at [Company] — [Your Name]\n\nDear [Recruiter Name],\n\nI have followed [Company]'s recent work closely and specialize in [Top Skills]. I would appreciate 10 minutes to connect regarding upcoming [Role] openings on your team.\n\nWarm regards,\n[Your Name]`,
  },
  {
    id: 'tpl-thank',
    name: 'Post-Interview Thank-You',
    type: 'thank_you' as const,
    body: `Subject: Thank you — [Role] Conversation ([Your Name])\n\nDear [Recruiter Name],\n\nThank you for taking the time to discuss the [Role] opportunity at [Company]. Our conversation reinforced my excitement about the team's goals and how my verified background can add value.\n\nBest regards,\n[Your Name]`,
  },
];

export function RecruiterPage() {
  const { user } = useAuth();
  const userId = user!.id;
  const queryClient = useQueryClient();
  const location = useLocation();
  const navState = (location.state as { jobTitle?: string; company?: string; jobDescription?: string; recruiterEmail?: string } | null) || null;

  const [tab, setTab] = useState<'cover_letter' | 'recruiter_email' | 'library'>('cover_letter');
  const [jobTitle, setJobTitle] = useState(navState?.jobTitle || '');
  const [company, setCompany] = useState(navState?.company || '');
  const [jobDescription, setJobDescription] = useState(navState?.jobDescription || '');
  const [recruiterName, setRecruiterName] = useState('');
  const [recruiterEmail, setRecruiterEmail] = useState(navState?.recruiterEmail || '');
  const [emailType, setEmailType] = useState<'application' | 'follow_up' | 'cold_outreach' | 'thank_you'>('application');
  const [tone, setTone] = useState<'executive' | 'confident' | 'concise' | 'warm'>('executive');
  const [draft, setDraft] = useState('');
  const [subjectLine, setSubjectLine] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (navState?.jobTitle) setJobTitle(navState.jobTitle);
    if (navState?.company) setCompany(navState.company);
    if (navState?.jobDescription) setJobDescription(navState.jobDescription);
    if (navState?.recruiterEmail) setRecruiterEmail(navState.recruiterEmail);
  }, [navState]);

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

  const { data: coverLetters = [] } = useQuery({
    queryKey: ['coverLetters', userId],
    queryFn: () => listCoverLetters(userId),
  });

  const primaryResume = resumes.find((r) => r.isPrimary) || resumes[0] || null;
  const knownContacts = applications.filter((a) => a.recruiterEmail || a.recruiterName);

  const handleGenerate = async () => {
    if (!jobTitle.trim() || !company.trim()) {
      toast.error('Enter both target job title and company name');
      return;
    }
    setGenerating(true);
    try {
      const action = tab === 'recruiter_email' ? 'recruiter_email' : 'cover_letter';
      const res = await callAiAssistant({
        action,
        profile: profile ?? null,
        resumeText: primaryResume?.rawText,
        jobTitle,
        company,
        jobDescription,
        recruiterName,
        emailType,
        tone,
      });
      setDraft(res.content);
      const subj = typeof res.structured?.subject === 'string'
        ? res.structured.subject
        : `Application: ${jobTitle} — ${profile?.fullName || user?.fullName || ''}`;
      setSubjectLine(subj);
      toast.success(action === 'cover_letter' ? 'Tailored cover letter drafted' : 'Recruiter email drafted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveCoverLetter = async () => {
    if (!draft.trim()) return;
    await saveCoverLetter(userId, {
      title: `${jobTitle || 'Role'} — ${company || 'Company'}`,
      company: company || 'Target Company',
      jobTitle: jobTitle || 'Target Role',
      tone,
      content: draft,
      resumeId: primaryResume?.id ?? null,
    });
    queryClient.invalidateQueries({ queryKey: ['coverLetters', userId] });
    toast.success('Saved to Cover Letters Library');
  };

  const openMailClient = () => {
    const cleanBody = draft.replace(/^\*\*Subject:\*\*.*\n+/i, '');
    const mailto = `mailto:${encodeURIComponent(recruiterEmail)}?subject=${encodeURIComponent(subjectLine || `Regarding ${jobTitle} at ${company}`)}&body=${encodeURIComponent(cleanBody)}`;
    window.location.href = mailto;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Recruiter Assistant & Cover Letters
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate tailored cover letters and recruiter outreach drafts. CareerPilot never auto-sends emails without your explicit approval.
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0F1B33]">
          {[
            { id: 'cover_letter', label: 'Cover Letter' },
            { id: 'recruiter_email', label: 'Recruiter Email' },
            { id: 'library', label: `Saved (${coverLetters.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id ? 'bg-[#0B162C] text-white dark:bg-emerald-600' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Approval Notice */}
      <div className="flex items-center gap-2.5 rounded-xl bg-slate-100 px-4 py-2.5 text-xs text-slate-700 dark:bg-[#0F1B33] dark:text-slate-300">
        <ShieldAlert className="h-4 w-4 shrink-0 text-emerald-500" />
        <span>
          Human-in-the-loop safety: All emails and letters are drafts for your review. Copy or open in your own email client when ready.
        </span>
      </div>

      {tab === 'library' ? (
        <div className="space-y-4">
          {coverLetters.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0F1B33]">
              <FileText className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-bold">No saved cover letters yet</p>
              <p className="mt-1 text-xs text-slate-500">Generate a tailored cover letter and click Save to build your reusable library.</p>
            </div>
          ) : (
            coverLetters.map((cl) => (
              <div key={cl.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-[#0F1B33]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold">{cl.title}</h3>
                    <p className="text-xs text-slate-500">
                      Tone: {cl.tone} • Saved {new Date(cl.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(cl.content);
                        toast.success('Copied cover letter');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCoverLetter(userId, cl.id);
                        queryClient.invalidateQueries({ queryKey: ['coverLetters', userId] });
                        toast.success('Cover letter deleted');
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700 dark:bg-[#0B162C] dark:text-slate-300">
                  {cl.content}
                </pre>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Composer */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#0F1B33]">
            <h2 className="font-display text-base font-bold">
              {tab === 'cover_letter' ? 'Cover Letter Inputs' : 'Recruiter Email Composer'}
            </h2>

            {knownContacts.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-slate-500">Prefill from Tracked Application</label>
                <select
                  onChange={(e) => {
                    const app = knownContacts.find((a) => a.id === e.target.value);
                    if (app) {
                      setJobTitle(app.jobTitle);
                      setCompany(app.company);
                      setRecruiterName(app.recruiterName);
                      setRecruiterEmail(app.recruiterEmail);
                    }
                  }}
                  defaultValue=""
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                >
                  <option value="">Select a tracked recruiter contact…</option>
                  {knownContacts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.company} — {a.recruiterName || a.recruiterEmail} ({a.jobTitle})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold">Job Title *</label>
                <input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Senior Frontend Engineer"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Company *</label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme Technologies"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Recruiter / Hiring Manager</label>
                <input
                  value={recruiterName}
                  onChange={(e) => setRecruiterName(e.target.value)}
                  placeholder="Hiring Team"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Recruiter Email (if published)</label>
                <input
                  type="email"
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  placeholder="careers@company.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as typeof tone)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                >
                  <option value="executive">Executive</option>
                  <option value="confident">Confident</option>
                  <option value="concise">Concise</option>
                  <option value="warm">Warm & Collaborative</option>
                </select>
              </div>
              {tab === 'recruiter_email' && (
                <div>
                  <label className="text-xs font-semibold">Email Type</label>
                  <select
                    value={emailType}
                    onChange={(e) => setEmailType(e.target.value as typeof emailType)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                  >
                    <option value="application">Application Introduction</option>
                    <option value="follow_up">Application Follow-Up</option>
                    <option value="cold_outreach">Cold Outreach</option>
                    <option value="thank_you">Post-Interview Thank-You</option>
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold">Job Description Excerpt (optional)</label>
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste role responsibilities to align your real skills..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate {tab === 'cover_letter' ? 'Tailored Cover Letter' : 'Recruiter Email'}
            </button>

            {tab === 'recruiter_email' && (
              <div className="border-t border-slate-200 pt-4 space-y-2 dark:border-slate-800">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Quick Templates</p>
                {EMAIL_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setDraft(
                        tpl.body
                          .replace(/\[Role\]/g, jobTitle || '[Role]')
                          .replace(/\[Company\]/g, company || '[Company]')
                          .replace(/\[Recruiter Name\]/g, recruiterName || 'Hiring Team')
                          .replace(/\[Your Name\]/g, profile?.fullName || user?.fullName || '[Your Name]')
                          .replace(/\[Top Skills\]/g, profile?.skills.slice(0, 3).join(', ') || '[Top Skills]')
                      );
                      setEmailType(tpl.type);
                    }}
                    className="block w-full rounded-xl border border-slate-200 px-3 py-2 text-left text-xs font-semibold hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    Use Template: {tpl.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Editor & Actions */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0F1B33]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold">Editable Draft</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!draft.trim()}
                  onClick={() => {
                    navigator.clipboard.writeText(draft);
                    toast.success('Draft copied to clipboard');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
                {tab === 'cover_letter' ? (
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={handleSaveCoverLetter}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B162C] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40 dark:bg-emerald-600"
                  >
                    <Save className="h-3.5 w-3.5" /> Save to Library
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={openMailClient}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B162C] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40 dark:bg-emerald-600"
                  >
                    <Mail className="h-3.5 w-3.5" /> Open in Email Client
                  </button>
                )}
              </div>
            </div>
            <textarea
              rows={18}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Your generated cover letter or recruiter outreach draft will appear here for review and editing..."
              className="flex-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed dark:border-slate-800 dark:bg-[#0B162C]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
