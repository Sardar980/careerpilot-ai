import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import {
  createResumeRecord,
  deleteResume,
  getPrivateResumeSignedUrl,
  getProfile,
  listResumes,
  replaceResumeRecord,
  setPrimaryResume,
  upsertProfile,
} from '@/lib/dataService';
import {
  extractTextFromFile,
  generateDownloadableResumePdf,
  parseResumeText,
  validateResumeFile,
} from '@/lib/resumeParser';
import type { ResumeRecord } from '@/types/career';

export function ResumesPage() {
  const { user, isDemoMode } = useAuth();
  const userId = user!.id;
  const queryClient = useQueryClient();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [versionInput, setVersionInput] = useState('v1.0');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replacingResume, setReplacingResume] = useState<ResumeRecord | null>(null);
  const [showRawText, setShowRawText] = useState(false);

  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ['resumes', userId],
    queryFn: () => listResumes(userId),
  });

  const { data: profile } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId, user?.email, user?.fullName),
  });

  const activeResume = resumes.find((r) => r.id === selectedId) || resumes.find((r) => r.isPrimary) || resumes[0] || null;

  const processUpload = async (file: File) => {
    const check = validateResumeFile(file);
    if (!check.valid || !check.fileType) {
      toast.error(check.error || 'Invalid file');
      return;
    }

    setUploading(true);
    try {
      const rawText = await extractTextFromFile(file, check.fileType);
      const analysis = parseResumeText(rawText);
      const cleanTitle = titleInput.trim() || file.name.replace(/\.(pdf|docx)$/i, '');
      const cleanVersion = versionInput.trim() || `v${resumes.length + 1}.0`;

      const created = await createResumeRecord({
        userId,
        file,
        title: cleanTitle,
        versionLabel: cleanVersion,
        fileType: check.fileType,
        rawText,
        parsedData: analysis.parsedData,
        qualityScore: analysis.qualityScore,
        atsScore: analysis.atsScore,
        missingSkills: analysis.missingSkills,
        recommendations: analysis.recommendations,
        setPrimary: resumes.length === 0,
      });

      queryClient.invalidateQueries({ queryKey: ['resumes', userId] });
      queryClient.invalidateQueries({ queryKey: ['activities', userId] });
      setSelectedId(created.id);
      setTitleInput('');
      setVersionInput(`v${resumes.length + 2}.0`);
      toast.success(`Resume parsed! Quality ${created.qualityScore}/100 • ATS ${created.atsScore}/100`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not process resume file');
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceFile = async (file: File) => {
    if (!replacingResume) return;
    const check = validateResumeFile(file);
    if (!check.valid || !check.fileType) {
      toast.error(check.error || 'Invalid file');
      return;
    }

    setUploading(true);
    try {
      const rawText = await extractTextFromFile(file, check.fileType);
      const analysis = parseResumeText(rawText);
      await replaceResumeRecord({
        existing: replacingResume,
        file,
        fileType: check.fileType,
        rawText,
        parsedData: analysis.parsedData,
        qualityScore: analysis.qualityScore,
        atsScore: analysis.atsScore,
        missingSkills: analysis.missingSkills,
        recommendations: analysis.recommendations,
      });
      queryClient.invalidateQueries({ queryKey: ['resumes', userId] });
      toast.success('Resume version replaced and re-scored');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Replacement failed');
    } finally {
      setUploading(false);
      setReplacingResume(null);
    }
  };

  const handleOpenPrivateFile = async (resume: ResumeRecord) => {
    if (!resume.storagePath) {
      toast.info('Local demo resumes store parsed text in browser storage. Sign in with a Supabase cloud account for private file downloads.');
      setShowRawText(true);
      return;
    }
    try {
      const signed = await getPrivateResumeSignedUrl(resume.storagePath);
      if (signed) window.open(signed, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not generate private signed URL');
    }
  };

  const handleSyncToProfile = async (resume: ResumeRecord) => {
    if (!profile) return;
    const p = resume.parsedData;
    const mergedSkills = Array.from(new Set([...profile.skills, ...(p.skills ?? [])]));
    const updated = await upsertProfile({
      ...profile,
      fullName: profile.fullName || p.contact?.name || '',
      phone: profile.phone || p.contact?.phone || '',
      location: profile.location || p.contact?.location || '',
      linkedinUrl: profile.linkedinUrl || p.contact?.linkedin || '',
      githubUrl: profile.githubUrl || p.contact?.github || '',
      portfolioUrl: profile.portfolioUrl || p.contact?.portfolio || '',
      summary: profile.summary || p.summary || '',
      yearsExperience: Math.max(profile.yearsExperience, p.estimatedYearsExperience || 0),
      skills: mergedSkills,
      education: profile.education.length > 0 ? profile.education : p.education ?? [],
      experience: profile.experience.length > 0 ? profile.experience : p.experience ?? [],
      certifications: profile.certifications.length > 0 ? profile.certifications : p.certifications ?? [],
      projects: profile.projects.length > 0 ? profile.projects : p.projects ?? [],
      preferredRoles: profile.preferredRoles.length > 0 ? profile.preferredRoles : p.suggestedTitles?.slice(0, 3) ?? [],
    });
    queryClient.setQueryData(['profile', userId], updated);
    toast.success('Parsed skills, contact, and career details synced into your Profile!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">CV & Resume Lab</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload multiple PDF or DOCX versions into private storage, run ATS diagnostics, and export clean PDFs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (profile) {
              generateDownloadableResumePdf(profile, `${(profile.fullName || 'CareerPilot').replace(/\s+/g, '-')}-ATS-CV.pdf`);
              toast.success('Downloadable ATS PDF resume generated from your profile');
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162749] dark:bg-emerald-600"
        >
          <Download className="h-4 w-4" /> Download ATS PDF
        </button>
      </div>

      {/* Upload Dropzone */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Resume Version Title</label>
            <input
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="e.g., Senior Full-Stack Engineer CV"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Version Tag</label>
            <input
              value={versionInput}
              onChange={(e) => setVersionInput(e.target.value)}
              placeholder="v1.0"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processUpload(file);
          }}
          onClick={() => !uploading && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
            dragActive
              ? 'border-emerald-500 bg-emerald-500/10'
              : 'border-slate-300 bg-slate-50/70 hover:border-emerald-500/60 dark:border-slate-700 dark:bg-[#0B162C]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processUpload(file);
              e.target.value = '';
            }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleReplaceFile(file);
              e.target.value = '';
            }}
          />

          {uploading ? (
            <Loader2 className="h-9 w-9 animate-spin text-emerald-500" />
          ) : (
            <UploadCloud className="h-9 w-9 text-emerald-500" />
          )}
          <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
            {uploading ? 'Extracting text, parsing structure & scoring ATS fit…' : 'Drag & drop your PDF or DOCX resume here, or click to browse'}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5 text-emerald-500" />
            {isDemoMode
              ? 'Local Demo Mode: parsed locally in browser (max 10 MB)'
              : 'Stored privately in user-scoped Supabase Storage (never public, max 10 MB)'}
          </p>
        </div>
      </div>

      {/* Resumes List & Analysis */}
      {isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800/40" />
      ) : resumes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0F1B33]">
          <FileText className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-display text-base font-bold">No resumes uploaded yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Upload your first PDF or DOCX resume above to extract skills, calculate ATS & quality scores, and unlock tailored job recommendations.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Version Sidebar */}
          <div className="space-y-3 lg:col-span-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Saved Versions ({resumes.length})
            </h2>
            {resumes.map((res) => {
              const selected = activeResume?.id === res.id;
              return (
                <div
                  key={res.id}
                  onClick={() => setSelectedId(res.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    selected
                      ? 'border-emerald-500 bg-emerald-50/40 shadow-sm dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0F1B33]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-900 dark:text-white">{res.title}</span>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase dark:bg-slate-800">
                          {res.versionLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {res.fileName} • {(res.fileSize / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    {res.isPrimary && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        <Star className="h-3 w-3 fill-current" /> Primary
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-3 text-xs font-mono">
                    <span className="text-emerald-600 dark:text-emerald-400">ATS {res.atsScore}%</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-700 dark:text-slate-300">Quality {res.qualityScore}%</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    {!res.isPrimary && (
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await setPrimaryResume(userId, res.id);
                          queryClient.invalidateQueries({ queryKey: ['resumes', userId] });
                          toast.success('Set as primary resume');
                        }}
                        className="text-xs font-semibold text-emerald-600 hover:underline"
                      >
                        Set Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReplacingResume(res);
                        replaceInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    >
                      <RefreshCw className="h-3 w-3" /> Replace
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPrivateFile(res);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    >
                      <ExternalLink className="h-3 w-3" /> Private View
                    </button>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await deleteResume(res);
                        queryClient.invalidateQueries({ queryKey: ['resumes', userId] });
                        toast.success('Resume deleted');
                      }}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Resume Deep Diagnostics */}
          {activeResume && (
            <div className="space-y-5 lg:col-span-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F1B33]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {activeResume.title} ({activeResume.versionLabel})
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activeResume.parsedData.wordCount || 0} words parsed • Sections:{' '}
                      {activeResume.parsedData.sectionsDetected?.join(', ') || 'General'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSyncToProfile(activeResume)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Sync Extracted Data to Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRawText((v) => !v)}
                      className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      {showRawText ? 'Hide Extracted Text' : 'Preview Parsed Text'}
                    </button>
                  </div>
                </div>

                {/* Score Cards */}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#0B162C] p-4 text-white">
                    <p className="text-xs text-slate-300">Overall Quality Score</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-bold text-emerald-400">{activeResume.qualityScore}</span>
                      <span className="text-xs text-slate-400">/ 100</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-emerald-400" style={{ width: `${activeResume.qualityScore}%` }} />
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0B162C] p-4 text-white">
                    <p className="text-xs text-slate-300">ATS Compatibility Score</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-bold text-sky-400">{activeResume.atsScore}</span>
                      <span className="text-xs text-slate-400">/ 100</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-sky-400" style={{ width: `${activeResume.atsScore}%` }} />
                    </div>
                  </div>
                </div>

                {/* Extracted Skills & Missing Skills */}
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Identified Skills ({activeResume.parsedData.skills?.length || 0})
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(activeResume.parsedData.skills ?? []).length === 0 ? (
                        <span className="text-xs text-slate-500">No dictionary keywords detected yet.</span>
                      ) : (
                        activeResume.parsedData.skills.map((s) => (
                          <span key={s} className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            {s}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      High-Demand Skills Missing from CV
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeResume.missingSkills.map((s) => (
                        <span key={s} className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                          + {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Extracted Contact, Education & Experience */}
                <div className="mt-5 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Extracted Contact</h3>
                    <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      <li><strong>Name:</strong> {activeResume.parsedData.contact?.name || '—'}</li>
                      <li><strong>Email:</strong> {activeResume.parsedData.contact?.email || '—'}</li>
                      <li><strong>Phone:</strong> {activeResume.parsedData.contact?.phone || '—'}</li>
                      <li><strong>Est. Exp:</strong> {activeResume.parsedData.estimatedYearsExperience || 0} yr(s)</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Extracted Education</h3>
                    <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {(activeResume.parsedData.education ?? []).length === 0 ? (
                        <li className="text-slate-400">None detected</li>
                      ) : (
                        activeResume.parsedData.education.map((e) => (
                          <li key={e.id}>{e.degree} — {e.institution}</li>
                        ))
                      )}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Suggested Titles</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(activeResume.parsedData.suggestedTitles ?? []).map((t) => (
                        <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium dark:bg-slate-800">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    ATS & Quality Recommendations
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {activeResume.recommendations.length === 0 ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" /> Outstanding ATS structure and keyword strength!
                      </div>
                    ) : (
                      activeResume.recommendations.map((rec) => (
                        <div
                          key={rec.id}
                          className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <AlertTriangle
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              rec.severity === 'high'
                                ? 'text-rose-500'
                                : rec.severity === 'medium'
                                ? 'text-amber-500'
                                : 'text-sky-500'
                            }`}
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{rec.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{rec.detail}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {showRawText && (
                  <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Extracted Document Preview</h3>
                    <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-mono text-xs text-slate-700 dark:bg-[#0B162C] dark:text-slate-300">
                      {activeResume.rawText || 'No selectable text extracted from file.'}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
