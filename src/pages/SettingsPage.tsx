import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Loader2,
  Mail,
  Save,
  Server,
  Shield,
  Sun,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, type ThemeMode } from '@/contexts/ThemeContext';
import {
  exportAllUserData,
  getPreferences,
  purgeUserApplicationData,
  savePreferences,
} from '@/lib/dataService';
import { fetchSystemHealth, requestServerAccountDeletion } from '@/lib/apiClient';
import type { UserPreferences } from '@/types/career';

export function SettingsPage() {
  const { user, session, isDemoMode, updatePassword, updateEmail, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailUpdatedBanner = searchParams.get('email_updated') === '1';
  const queryClient = useQueryClient();
  const userId = user!.id;

  const { data: loadedPrefs } = useQuery({
    queryKey: ['preferences', userId],
    queryFn: () => getPreferences(userId),
  });

  const { data: health } = useQuery({
    queryKey: ['system-health'],
    queryFn: fetchSystemHealth,
    retry: 1,
  });

  const [prefs, setPrefs] = useState<UserPreferences>({
    userId,
    theme,
    emailAlerts: true,
    followUpReminders: true,
    weeklyDigest: true,
    profileDiscoverable: false,
    aiTone: 'executive',
    defaultCurrency: 'USD',
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (loadedPrefs) setPrefs(loadedPrefs);
  }, [loadedPrefs]);

  const handleSavePrefs = async () => {
    setBusy('prefs');
    try {
      await savePreferences({ ...prefs, theme });
      queryClient.invalidateQueries({ queryKey: ['preferences', userId] });
      toast.success('Preferences saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save preferences');
    } finally {
      setBusy(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setBusy('pw');
    const { error } = await updatePassword(newPassword);
    setBusy(null);
    if (error) toast.error(error);
    else {
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully');
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.includes('@')) {
      toast.error('Enter a valid email address');
      return;
    }
    setBusy('email');
    const { error } = await updateEmail(newEmail);
    setBusy(null);
    if (error) toast.error(error);
    else toast.success('Verification email sent to confirm your email address change');
  };

  const handleExportData = async () => {
    setBusy('export');
    try {
      const json = await exportAllUserData(userId);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careerpilot-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Full personal data archive exported');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      toast.error('Type DELETE in all caps to confirm permanent removal');
      return;
    }
    setBusy('delete');
    try {
      await purgeUserApplicationData(userId);
      if (!isDemoMode && session?.access_token) {
        const res = await requestServerAccountDeletion(session.access_token);
        if (!res.deleted && res.note) {
          toast.info(res.note);
        }
      }
      await signOut();
      toast.success('Your CareerPilot AI data has been deleted');
      navigate('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Account deletion encountered an error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          Settings, Security & Privacy
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage appearance, notification alerts, credentials, data portability, and account deletion.
        </p>
      </div>

      {emailUpdatedBanner && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 p-4 text-xs text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your email address change has been verified and confirmed with Supabase Auth.</span>
        </div>
      )}

      {/* Appearance & Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sun className="h-5 w-5 text-emerald-500" />
            <h2 className="font-display text-lg font-bold">Appearance & Notification Preferences</h2>
          </div>
          <button
            type="button"
            onClick={handleSavePrefs}
            disabled={busy === 'prefs'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            {busy === 'prefs' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Preferences
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Theme Mode</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeMode)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
              <option value="system">Match System</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Default AI Tone</label>
            <select
              value={prefs.aiTone}
              onChange={(e) => setPrefs({ ...prefs, aiTone: e.target.value as UserPreferences['aiTone'] })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            >
              <option value="executive">Executive</option>
              <option value="confident">Confident</option>
              <option value="concise">Concise</option>
              <option value="warm">Warm</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Default Currency</label>
            <select
              value={prefs.defaultCurrency}
              onChange={(e) => setPrefs({ ...prefs, defaultCurrency: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="PKR">PKR</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: 'emailAlerts', label: 'Job Match Email Alerts', desc: 'Notify when saved searches find strong roles' },
            { key: 'followUpReminders', label: 'Application Follow-Up Reminders', desc: 'Highlight upcoming follow-up dates in Dashboard' },
            { key: 'weeklyDigest', label: 'Weekly Career Progress Digest', desc: 'Summary of applications, interviews & skill progress' },
            { key: 'profileDiscoverable', label: 'Private Profile Only (Off = Private)', desc: 'Keep your CV and profile strictly private by default' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer dark:border-slate-800"
            >
              <div>
                <p className="text-xs font-bold">{item.label}</p>
                <p className="text-[11px] text-slate-500">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(prefs[item.key as keyof UserPreferences])}
                onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-emerald-600"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Account Credentials */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F1B33]"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-500" />
            <h2 className="font-display text-base font-bold">Change Password</h2>
          </div>
          {isDemoMode && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Password management is enabled for signed-in Supabase cloud accounts.
            </p>
          )}
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={isDemoMode}
            placeholder="New password (min 8 characters)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isDemoMode}
            placeholder="Confirm new password"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          <button
            type="submit"
            disabled={isDemoMode || busy === 'pw'}
            className="rounded-xl bg-[#0B162C] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-emerald-600"
          >
            Update Password
          </button>
        </form>

        <form
          onSubmit={handleUpdateEmail}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F1B33]"
        >
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-emerald-500" />
            <h2 className="font-display text-base font-bold">Update Email Address</h2>
          </div>
          <p className="text-xs text-slate-500">
            Changing your email triggers a verification confirmation link to protect your account.
          </p>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            disabled={isDemoMode}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          <button
            type="submit"
            disabled={isDemoMode || busy === 'email'}
            className="rounded-xl bg-[#0B162C] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-emerald-600"
          >
            Send Email Verification Change
          </button>
        </form>
      </div>

      {/* Live Infrastructure & Integrations Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-emerald-500" />
          <h2 className="font-display text-base font-bold">Platform & Integration Status</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-[#0B162C]">
            <p className="font-semibold text-slate-500">Authentication & DB</p>
            <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">
              {isDemoMode ? 'Local Demo Mode' : 'Supabase Cloud (RLS Active)'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-[#0B162C]">
            <p className="font-semibold text-slate-500">Auth Email Delivery</p>
            <p className="mt-1 font-bold">
              {health?.emailDelivery
                ? health.emailDelivery.mode === 'production-verified'
                  ? `Resend Verified (${health.emailDelivery.senderName})`
                  : health.emailDelivery.mode === 'development-onboarding'
                  ? 'Resend Dev Mode (Owner-Only Testing)'
                  : 'Supabase Auth (Custom SMTP Pending)'
                : 'Checking…'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-[#0B162C]">
            <p className="font-semibold text-slate-500">AI Assistant Engine</p>
            <p className="mt-1 font-bold">
              {health ? `${health.ai.activeEngine} (${health.ai.llmConfigured ? 'LLM Live' : 'Deterministic Engine'})` : 'Checking…'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-[#0B162C]">
            <p className="font-semibold text-slate-500">Job Search Providers</p>
            <p className="mt-1 font-bold">
              {health
                ? Object.entries(health.jobProviders)
                    .filter(([, s]) => s === 'live')
                    .map(([k]) => k)
                    .join(', ')
                : 'Remotive, Arbeitnow, Jobicy'}
            </p>
          </div>
        </div>
      </section>

      {/* Data Export & Account Deletion */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F1B33]">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-500" />
          <h2 className="font-display text-lg font-bold">Data Portability & Account Deletion</h2>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <p className="text-sm font-bold">Export All Personal Data (JSON)</p>
            <p className="text-xs text-slate-500">
              Download your complete profile, resumes metadata, saved jobs, applications, cover letters, and activity logs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            disabled={busy === 'export'}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
          >
            <Download className="h-4 w-4 text-emerald-500" /> Export JSON
          </button>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-3 dark:border-rose-900/60 dark:bg-rose-950/20">
          <div>
            <p className="text-sm font-bold text-rose-700 dark:text-rose-400">Danger Zone — Delete Account & Data</p>
            <p className="text-xs text-rose-600/90 dark:text-rose-300/80">
              Permanently erases your private CV files, profile, tracked applications, and saved letters. Type <strong>DELETE</strong> to confirm.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              className="rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-mono dark:border-rose-800 dark:bg-[#0B162C]"
            />
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={busy === 'delete'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" /> Permanently Delete Account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
