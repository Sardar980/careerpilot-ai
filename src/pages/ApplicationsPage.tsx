import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Download,
  ExternalLink,
  KanbanSquare,
  Plus,
  Search,
  Table2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import {
  createApplication,
  deleteApplication,
  exportApplicationsCsv,
  listApplications,
  listResumes,
  updateApplication,
} from '@/lib/dataService';
import type { ApplicationRecord, ApplicationStatus } from '@/types/career';

const STATUSES: Array<{ key: ApplicationStatus; label: string; badge: string }> = [
  { key: 'saved', label: 'Saved', badge: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  { key: 'preparing', label: 'Preparing', badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  { key: 'applied', label: 'Applied', badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' },
  { key: 'interview', label: 'Interview', badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  { key: 'offer', label: 'Offer', badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  { key: 'rejected', label: 'Rejected', badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  { key: 'withdrawn', label: 'Withdrawn', badge: 'bg-slate-300/60 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
];

export function ApplicationsPage() {
  const { user } = useAuth();
  const userId = user!.id;
  const queryClient = useQueryClient();

  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ApplicationRecord | null>(null);

  const [newForm, setNewForm] = useState({
    jobTitle: '',
    company: '',
    location: 'Remote',
    workMode: 'remote',
    salaryRange: '',
    applyUrl: '',
    status: 'saved' as ApplicationStatus,
    followUpDate: '',
    recruiterName: '',
    recruiterEmail: '',
    notes: '',
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['applications', userId],
    queryFn: () => listApplications(userId),
  });

  const { data: resumes = [] } = useQuery({
    queryKey: ['resumes', userId],
    queryFn: () => listResumes(userId),
  });

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return applications.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (q && !`${a.jobTitle} ${a.company} ${a.location} ${a.notes} ${a.recruiterName}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [applications, search, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.jobTitle.trim() || !newForm.company.trim()) {
      toast.error('Job title and company are required');
      return;
    }
    await createApplication(userId, newForm);
    queryClient.invalidateQueries({ queryKey: ['applications', userId] });
    queryClient.invalidateQueries({ queryKey: ['activities', userId] });
    setShowAdd(false);
    setNewForm({
      jobTitle: '',
      company: '',
      location: 'Remote',
      workMode: 'remote',
      salaryRange: '',
      applyUrl: '',
      status: 'saved',
      followUpDate: '',
      recruiterName: '',
      recruiterEmail: '',
      notes: '',
    });
    toast.success('Application added to tracker');
  };

  const handleStatusChange = async (app: ApplicationRecord, status: ApplicationStatus) => {
    await updateApplication(userId, app.id, { status }, app);
    queryClient.invalidateQueries({ queryKey: ['applications', userId] });
    toast.success(`${app.jobTitle} moved to ${status}`);
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const orig = applications.find((a) => a.id === editing.id);
    await updateApplication(userId, editing.id, editing, orig);
    queryClient.invalidateQueries({ queryKey: ['applications', userId] });
    setEditing(null);
    toast.success('Application updated');
  };

  const handleExportCsv = () => {
    const csv = exportApplicationsCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `careerpilot-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported applications CSV');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Application Tracker</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track every application stage, follow-up reminder, recruiter contact, and status history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111E38] dark:text-slate-200"
          >
            <Download className="h-4 w-4 text-emerald-500" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" /> Add Application
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-52 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, recruiter, notes..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-[#0F1B33]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0F1B33]"
          >
            <option value="all">All Statuses ({applications.length})</option>
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label} ({applications.filter((a) => a.status === s.key).length})
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0F1B33]">
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              view === 'kanban' ? 'bg-[#0B162C] text-white dark:bg-emerald-600' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <KanbanSquare className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setView('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              view === 'table' ? 'bg-[#0B162C] text-white dark:bg-emerald-600' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" /> Table
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {view === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUSES.map((col) => {
            const items = filtered.filter((a) => a.status === col.key);
            return (
              <div
                key={col.key}
                className="flex w-72 shrink-0 flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3 dark:border-slate-800 dark:bg-[#0B162C]/70"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${col.badge}`}>{col.label}</span>
                  <span className="font-mono text-xs font-semibold text-slate-500">{items.length}</span>
                </div>
                <div className="space-y-2.5">
                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-[11px] text-slate-400 dark:border-slate-700">
                      No items in {col.label}
                    </div>
                  ) : (
                    items.map((app) => (
                      <div
                        key={app.id}
                        onClick={() => setEditing(app)}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-emerald-500/50 dark:border-slate-800 dark:bg-[#0F1B33]"
                      >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{app.jobTitle}</p>
                        <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">{app.company}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          {app.matchScore > 0 && (
                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              {app.matchScore}% match
                            </span>
                          )}
                          {app.followUpDate && (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <Calendar className="h-3 w-3" /> {app.followUpDate}
                            </span>
                          )}
                          {app.recruiterName && (
                            <span className="inline-flex items-center gap-1">
                              <UserCheck className="h-3 w-3" /> {app.recruiterName}
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={`Change status for ${app.jobTitle}`}
                            value={app.status}
                            onChange={(e) => handleStatusChange(app, e.target.value as ApplicationStatus)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium dark:border-slate-700 dark:bg-[#0B162C]"
                          >
                            {STATUSES.map((s) => (
                              <option key={s.key} value={s.key}>
                                Move to: {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1B33]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#0B162C]">
              <tr>
                <th className="px-4 py-3">Role & Company</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Follow-Up</th>
                <th className="px-4 py-3">Recruiter</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No tracked applications match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{app.jobTitle}</p>
                      <p className="text-slate-500">{app.company} • {app.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app, e.target.value as ApplicationStatus)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-[#0B162C]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s.key} value={s.key}>{s.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 font-mono">{app.appliedAt ? app.appliedAt.slice(0, 10) : '—'}</td>
                    <td className="px-4 py-3 font-mono">{app.followUpDate || '—'}</td>
                    <td className="px-4 py-3">{app.recruiterName || app.recruiterEmail || '—'}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button type="button" onClick={() => setEditing(app)} className="font-semibold text-emerald-600 hover:underline">
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteApplication(userId, app.id);
                          queryClient.invalidateQueries({ queryKey: ['applications', userId] });
                          toast.success('Application removed');
                        }}
                        className="text-rose-500 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Application Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreate}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl dark:border-slate-700 dark:bg-[#0F1B33]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Track New Application</h2>
              <button type="button" onClick={() => setShowAdd(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold">Job Title *</label>
                <input
                  required
                  value={newForm.jobTitle}
                  onChange={(e) => setNewForm({ ...newForm, jobTitle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Company *</label>
                <input
                  required
                  value={newForm.company}
                  onChange={(e) => setNewForm({ ...newForm, company: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Stage</label>
                <select
                  value={newForm.status}
                  onChange={(e) => setNewForm({ ...newForm, status: e.target.value as ApplicationStatus })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                >
                  {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Follow-Up Date</label>
                <input
                  type="date"
                  value={newForm.followUpDate}
                  onChange={(e) => setNewForm({ ...newForm, followUpDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Location</label>
                <input
                  value={newForm.location}
                  onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Salary Range</label>
                <input
                  value={newForm.salaryRange}
                  onChange={(e) => setNewForm({ ...newForm, salaryRange: e.target.value })}
                  placeholder="$100k - $130k"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Recruiter Name</label>
                <input
                  value={newForm.recruiterName}
                  onChange={(e) => setNewForm({ ...newForm, recruiterName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Recruiter Email</label>
                <input
                  type="email"
                  value={newForm.recruiterEmail}
                  onChange={(e) => setNewForm({ ...newForm, recruiterEmail: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Application URL</label>
                <input
                  value={newForm.applyUrl}
                  onChange={(e) => setNewForm({ ...newForm, applyUrl: e.target.value })}
                  placeholder="https://company.com/careers/..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Notes</label>
                <textarea
                  rows={2}
                  value={newForm.notes}
                  onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500">
                Save Application
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Detail / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl dark:border-slate-700 dark:bg-[#0F1B33]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold">{editing.jobTitle}</h2>
                <p className="text-xs text-slate-500">{editing.company} • {editing.location}</p>
              </div>
              <button type="button" onClick={() => setEditing(null)}><X className="h-5 w-5" /></button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as ApplicationStatus })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                >
                  {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Linked Resume Version</label>
                <select
                  value={editing.resumeId || ''}
                  onChange={(e) => setEditing({ ...editing, resumeId: e.target.value || null })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                >
                  <option value="">None selected</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>{r.title} ({r.versionLabel})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Follow-Up Date</label>
                <input
                  type="date"
                  value={editing.followUpDate || ''}
                  onChange={(e) => setEditing({ ...editing, followUpDate: e.target.value || null })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Reminder Note</label>
                <input
                  value={editing.reminderNote}
                  onChange={(e) => setEditing({ ...editing, reminderNote: e.target.value })}
                  placeholder="Send thank-you email / review system design"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Recruiter Name</label>
                <input
                  value={editing.recruiterName}
                  onChange={(e) => setEditing({ ...editing, recruiterName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Recruiter Email</label>
                <input
                  value={editing.recruiterEmail}
                  onChange={(e) => setEditing({ ...editing, recruiterEmail: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Notes</label>
                <textarea
                  rows={3}
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B162C]"
                />
              </div>
            </div>

            {/* History */}
            <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-[#0B162C]">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Application History</p>
              <ul className="mt-2 space-y-1.5 text-xs">
                {editing.history.map((h, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <span className="capitalize font-semibold">{h.status} — {h.note || 'Updated'}</span>
                    <span className="font-mono text-[10px] text-slate-400">{new Date(h.at).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await deleteApplication(userId, editing.id);
                    queryClient.invalidateQueries({ queryKey: ['applications', userId] });
                    setEditing(null);
                    toast.success('Application deleted');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
                {editing.applyUrl && (
                  <a
                    href={editing.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Job Link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
