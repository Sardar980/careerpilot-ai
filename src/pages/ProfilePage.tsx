import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Download,
  GraduationCap,
  Loader2,
  Plus,
  Save,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { calculateProfileCompleteness, getProfile, upsertProfile } from '@/lib/dataService';
import { generateDownloadableResumePdf } from '@/lib/resumeParser';
import type { UserProfile } from '@/types/career';

const EMPLOYMENT_OPTIONS = ['remote', 'hybrid', 'onsite', 'full-time', 'part-time', 'contract', 'internship'];

export function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: loadedProfile, isLoading } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: () => getProfile(user!.id, user?.email, user?.fullName),
    enabled: Boolean(user?.id),
  });

  const [form, setForm] = useState<UserProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [countryInput, setCountryInput] = useState('');
  const [locInput, setLocInput] = useState('');

  useEffect(() => {
    if (loadedProfile) setForm(loadedProfile);
  }, [loadedProfile]);

  if (isLoading || !form) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
      </div>
    );
  }

  const completeness = calculateProfileCompleteness(form);

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await upsertProfile(form);
      queryClient.setQueryData(['profile', user!.id], saved);
      queryClient.invalidateQueries({ queryKey: ['activities', user!.id] });
      toast.success('Career profile saved & synced');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const addChip = (field: 'skills' | 'preferredRoles' | 'preferredCountries' | 'preferredLocations', val: string, clear: () => void) => {
    const clean = val.trim();
    if (!clean) return;
    if (form[field].some((v) => v.toLowerCase() === clean.toLowerCase())) {
      clear();
      return;
    }
    setForm({ ...form, [field]: [...form[field], clean] });
    clear();
  };

  const removeChip = (field: 'skills' | 'preferredRoles' | 'preferredCountries' | 'preferredLocations', item: string) => {
    setForm({ ...form, [field]: form[field].filter((v) => v !== item) });
  };

  const toggleEmployment = (opt: string) => {
    const exists = form.employmentPreferences.includes(opt);
    setForm({
      ...form,
      employmentPreferences: exists
        ? form.employmentPreferences.filter((x) => x !== opt)
        : [...form.employmentPreferences, opt],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Career Profile</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Powers transparent job compatibility scoring, AI tailoring, and downloadable ATS resumes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              generateDownloadableResumePdf(form, `${(form.fullName || 'CareerPilot').replace(/\s+/g, '-')}-Resume.pdf`);
              toast.success('ATS-friendly PDF resume downloaded');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111E38] dark:text-slate-200"
          >
            <Download className="h-4 w-4 text-emerald-500" /> Export PDF CV
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </div>

      {/* Completeness */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>Profile Completeness</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400">{completeness.percent}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${completeness.percent}%` }} />
        </div>
      </div>

      {/* Core Identity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="mb-4 flex items-center gap-2">
          <UserCircle2 className="h-5 w-5 text-emerald-500" />
          <h2 className="font-display text-lg font-bold">Personal & Contact Details</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Full Name</label>
            <input
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Contact Email</label>
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+92 300 0000000"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Professional Headline</label>
            <input
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              placeholder="Senior Full-Stack Engineer • React, TypeScript, Cloud"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Years of Experience</label>
            <input
              type="number"
              min={0}
              max={60}
              value={form.yearsExperience}
              onChange={(e) => setForm({ ...form, yearsExperience: Math.max(0, Number(e.target.value) || 0) })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Country</label>
            <input
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              placeholder="Pakistan / United States / Germany"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">City</label>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Islamabad / Remote"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Highest Education</label>
            <input
              value={form.educationLevel}
              onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
              placeholder="Bachelor's Degree in Computer Science"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">LinkedIn URL</label>
            <input
              value={form.linkedinUrl}
              onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
              placeholder="https://linkedin.com/in/username"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">GitHub URL</label>
            <input
              value={form.githubUrl}
              onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
              placeholder="https://github.com/username"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Portfolio URL</label>
            <input
              value={form.portfolioUrl}
              onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
              placeholder="https://yourportfolio.com"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Professional Summary</label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Summarize your verified strengths, technical focus, and measurable achievements..."
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
          </div>
        </div>
      </section>

      {/* Skills & Job Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-emerald-500" />
          <h2 className="font-display text-lg font-bold">Skills, Target Roles & Preferences</h2>
        </div>

        {/* Skills */}
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Verified Skills</label>
          <div className="mt-1.5 flex gap-2">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addChip('skills', skillInput, () => setSkillInput(''));
                }
              }}
              placeholder="Add skill (e.g., TypeScript, Python, AWS) and press Enter"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            />
            <button
              type="button"
              onClick={() => addChip('skills', skillInput, () => setSkillInput(''))}
              className="rounded-xl bg-[#0B162C] px-4 py-2 text-xs font-semibold text-white dark:bg-emerald-600"
            >
              Add
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {form.skills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              >
                {sk}
                <button type="button" onClick={() => removeChip('skills', sk)} aria-label={`Remove ${sk}`}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Preferred Roles */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Preferred Job Roles</label>
            <div className="mt-1.5 flex gap-1.5">
              <input
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChip('preferredRoles', roleInput, () => setRoleInput('')))}
                placeholder="e.g., Frontend Engineer"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <button
                type="button"
                onClick={() => addChip('preferredRoles', roleInput, () => setRoleInput(''))}
                className="rounded-xl bg-slate-900 px-3 text-xs text-white dark:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {form.preferredRoles.map((r) => (
                <span key={r} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
                  {r}
                  <button type="button" onClick={() => removeChip('preferredRoles', r)}><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          </div>

          {/* Preferred Countries */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Preferred Countries</label>
            <div className="mt-1.5 flex gap-1.5">
              <input
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChip('preferredCountries', countryInput, () => setCountryInput('')))}
                placeholder="e.g., UK, Germany, UAE"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <button
                type="button"
                onClick={() => addChip('preferredCountries', countryInput, () => setCountryInput(''))}
                className="rounded-xl bg-slate-900 px-3 text-xs text-white dark:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {form.preferredCountries.map((c) => (
                <span key={c} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
                  {c}
                  <button type="button" onClick={() => removeChip('preferredCountries', c)}><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          </div>

          {/* Preferred Cities/Locations */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Preferred Locations</label>
            <div className="mt-1.5 flex gap-1.5">
              <input
                value={locInput}
                onChange={(e) => setLocInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChip('preferredLocations', locInput, () => setLocInput('')))}
                placeholder="e.g., Remote, Dubai, Berlin"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
              />
              <button
                type="button"
                onClick={() => addChip('preferredLocations', locInput, () => setLocInput(''))}
                className="rounded-xl bg-slate-900 px-3 text-xs text-white dark:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {form.preferredLocations.map((l) => (
                <span key={l} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
                  {l}
                  <button type="button" onClick={() => removeChip('preferredLocations', l)}><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Employment & Salary */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Employment & Work Mode Preferences</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {EMPLOYMENT_OPTIONS.map((opt) => {
                const active = form.employmentPreferences.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleEmployment(opt)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      active
                        ? 'bg-[#0B162C] text-emerald-400 dark:bg-emerald-600 dark:text-white'
                        : 'border border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Currency</label>
              <select
                value={form.salaryCurrency}
                onChange={(e) => setForm({ ...form, salaryCurrency: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="PKR">PKR</option>
                <option value="AED">AED</option>
                <option value="CAD">CAD</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Min Annual Salary</label>
              <input
                type="number"
                value={form.salaryMin ?? ''}
                onChange={(e) => setForm({ ...form, salaryMin: e.target.value ? Number(e.target.value) : null })}
                placeholder="80000"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Max Annual Salary</label>
              <input
                type="number"
                value={form.salaryMax ?? ''}
                onChange={(e) => setForm({ ...form, salaryMax: e.target.value ? Number(e.target.value) : null })}
                placeholder="130000"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Experience & Education */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Work Experience */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Work Experience</h2>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  experience: [
                    ...form.experience,
                    { id: `exp-${Date.now()}`, role: '', company: '', startDate: '', endDate: '', current: false, highlights: [] },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" /> Add Role
            </button>
          </div>
          {form.experience.length === 0 ? (
            <p className="text-xs text-slate-500">No work history recorded yet. Upload a CV or add roles manually.</p>
          ) : (
            <div className="space-y-4">
              {form.experience.map((exp, idx) => (
                <div key={exp.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={exp.role}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, role: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      placeholder="Role / Job Title"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-[#0B162C]"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, experience: form.experience.filter((x) => x.id !== exp.id) })}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                      aria-label="Remove experience"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={exp.company}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, company: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      placeholder="Company"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                    />
                    <input
                      value={exp.startDate || ''}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, startDate: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      placeholder="Start (e.g. 2023)"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                    />
                    <input
                      value={exp.endDate || ''}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, endDate: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      placeholder="End or Present"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={exp.summary || ''}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...exp, summary: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    placeholder="Key responsibilities and verified achievements..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Education, Projects & Certifications */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F1B33]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-emerald-500" />
              <h2 className="font-display text-lg font-bold">Education, Projects & Certifications</h2>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  education: [...form.education, { id: `edu-${Date.now()}`, degree: '', institution: '', endYear: '' }],
                })
              }
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" /> Add Education
            </button>
          </div>
          <div className="space-y-3">
            {form.education.map((edu, idx) => (
              <div key={edu.id} className="grid grid-cols-12 gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <input
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="Degree (e.g., B.S. Computer Science)"
                  className="col-span-5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                />
                <input
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...edu, institution: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="Institution"
                  className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                />
                <input
                  value={edu.endYear || ''}
                  onChange={(e) => {
                    const next = [...form.education];
                    next[idx] = { ...edu, endYear: e.target.value };
                    setForm({ ...form, education: next });
                  }}
                  placeholder="Year"
                  className="col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, education: form.education.filter((x) => x.id !== edu.id) })}
                  className="col-span-1 flex items-center justify-center text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Certifications</h3>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    certifications: [...form.certifications, { id: `cert-${Date.now()}`, name: '', issuer: '', year: '' }],
                  })
                }
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                + Add Certification
              </button>
            </div>
            <div className="space-y-2">
              {form.certifications.map((cert, idx) => (
                <div key={cert.id} className="grid grid-cols-12 gap-2">
                  <input
                    value={cert.name}
                    onChange={(e) => {
                      const next = [...form.certifications];
                      next[idx] = { ...cert, name: e.target.value };
                      setForm({ ...form, certifications: next });
                    }}
                    placeholder="Certification name"
                    className="col-span-6 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                  />
                  <input
                    value={cert.issuer}
                    onChange={(e) => {
                      const next = [...form.certifications];
                      next[idx] = { ...cert, issuer: e.target.value };
                      setForm({ ...form, certifications: next });
                    }}
                    placeholder="Issuer"
                    className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                  />
                  <input
                    value={cert.year || ''}
                    onChange={(e) => {
                      const next = [...form.certifications];
                      next[idx] = { ...cert, year: e.target.value };
                      setForm({ ...form, certifications: next });
                    }}
                    placeholder="Year"
                    className="col-span-1 rounded-lg border border-slate-300 px-1.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, certifications: form.certifications.filter((x) => x.id !== cert.id) })}
                    className="col-span-1 flex items-center justify-center text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Portfolio Projects</h3>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    projects: [...form.projects, { id: `proj-${Date.now()}`, name: '', description: '', technologies: [] }],
                  })
                }
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                + Add Project
              </button>
            </div>
            <div className="space-y-2.5">
              {form.projects.map((proj, idx) => (
                <div key={proj.id} className="rounded-xl border border-slate-200 p-3 space-y-2 dark:border-slate-700">
                  <div className="flex gap-2">
                    <input
                      value={proj.name}
                      onChange={(e) => {
                        const next = [...form.projects];
                        next[idx] = { ...proj, name: e.target.value };
                        setForm({ ...form, projects: next });
                      }}
                      placeholder="Project name"
                      className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-[#0B162C]"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, projects: form.projects.filter((x) => x.id !== proj.id) })}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...proj, description: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    placeholder="Project outcome and architecture..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0B162C]"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
