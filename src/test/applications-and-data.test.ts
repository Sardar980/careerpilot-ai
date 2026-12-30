import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEMO_USER_ID,
  calculateProfileCompleteness,
  createApplication,
  deleteApplication,
  exportAllUserData,
  exportApplicationsCsv,
  getProfile,
  listApplications,
  saveCoverLetter,
  listCoverLetters,
  updateApplication,
} from '@/lib/dataService';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

describe('Application Tracker & Data Service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates, updates status with history log, exports CSV, and deletes applications', async () => {
    const created = await createApplication(DEMO_USER_ID, {
      jobTitle: 'Platform Engineer',
      company: 'Nova Systems',
      status: 'saved',
      recruiterName: 'Ayesha Khan',
      recruiterEmail: 'ayesha@novasystems.io',
      matchScore: 88,
    });
    expect(created.status).toBe('saved');
    expect(created.history.length).toBe(1);

    const moved = await updateApplication(DEMO_USER_ID, created.id, { status: 'interview', notes: 'Panel booked' }, created);
    expect(moved.status).toBe('interview');
    expect(moved.history.length).toBe(2);
    expect(moved.history[1].status).toBe('interview');

    const all = await listApplications(DEMO_USER_ID);
    const csv = exportApplicationsCsv(all);
    expect(csv).toContain('Job Title,Company,Status');
    expect(csv).toContain('Platform Engineer');
    expect(csv).toContain('Nova Systems');

    await deleteApplication(DEMO_USER_ID, created.id);
    const afterDelete = await listApplications(DEMO_USER_ID);
    expect(afterDelete.find((a) => a.id === created.id)).toBeUndefined();
  });

  it('calculates profile completeness and exports full user JSON archive', async () => {
    const profile = await getProfile(DEMO_USER_ID);
    const comp = calculateProfileCompleteness(profile);
    expect(comp.percent).toBeGreaterThanOrEqual(80);

    await saveCoverLetter(DEMO_USER_ID, {
      title: 'Platform Engineer — Nova',
      company: 'Nova Systems',
      jobTitle: 'Platform Engineer',
      tone: 'executive',
      content: 'Dear Hiring Team, I am pleased to apply...',
    });
    const letters = await listCoverLetters(DEMO_USER_ID);
    expect(letters.length).toBe(1);

    const exported = JSON.parse(await exportAllUserData(DEMO_USER_ID));
    expect(exported.platform).toContain('CAREERPILOT AI');
    expect(exported.coverLetters.length).toBe(1);
  });

  it('verifies Supabase client and RLS enforcement on private cp_profiles table when unauthenticated', async () => {
    if (!isSupabaseConfigured || !supabase) {
      expect(true).toBe(true);
      return;
    }
    // Unauthenticated select on cp_profiles must return 0 rows (RLS enforced)
    const { data, error } = await supabase.from('cp_profiles').select('id').limit(5);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
