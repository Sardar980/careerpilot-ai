import { supabase, RESUME_BUCKET } from '@/lib/supabase';
import type {
  ActivityLogRecord,
  ApplicationRecord,
  ApplicationStatus,
  CoverLetterRecord,
  JobListing,
  JobSearchFilters,
  NotificationRecord,
  ParsedResumeData,
  ResumeRecommendation,
  ResumeRecord,
  SavedJobRecord,
  SavedSearchRecord,
  UserPreferences,
  UserProfile,
} from '@/types/career';

export const DEMO_USER_ID = 'demo-local-user';
const DEMO_STORAGE_KEY = 'careerpilot_ai_demo_store_v1';

interface DemoStore {
  profile: UserProfile;
  resumes: ResumeRecord[];
  savedJobs: SavedJobRecord[];
  applications: ApplicationRecord[];
  coverLetters: CoverLetterRecord[];
  notifications: NotificationRecord[];
  savedSearches: SavedSearchRecord[];
  preferences: UserPreferences;
  activityLogs: ActivityLogRecord[];
}

function defaultProfile(userId: string, email = '', fullName = ''): UserProfile {
  return {
    id: userId,
    fullName,
    email,
    headline: '',
    summary: '',
    phone: '',
    location: '',
    country: '',
    city: '',
    linkedinUrl: '',
    githubUrl: '',
    portfolioUrl: '',
    yearsExperience: 0,
    educationLevel: '',
    skills: [],
    education: [],
    experience: [],
    certifications: [],
    projects: [],
    preferredRoles: [],
    preferredCountries: [],
    preferredLocations: [],
    employmentPreferences: ['remote', 'full-time'],
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: 'USD',
    searchPreferences: {},
  };
}

function createInitialDemoStore(): DemoStore {
  const now = new Date().toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
  const fiveDaysAgo = new Date(Date.now() - 5 * 86400000).toISOString();

  return {
    profile: {
      id: DEMO_USER_ID,
      fullName: 'Alex Morgan (Local Demo)',
      email: 'demo@careerpilot.local',
      headline: 'Full-Stack Software Engineer (React, TypeScript, Node.js, PostgreSQL)',
      summary:
        'Full-stack software engineer with 4+ years building reliable React, TypeScript, and Node.js web platforms with PostgreSQL and cloud deployments. Focused on clean architecture, performance, and measurable business outcomes.',
      phone: '+1 (555) 014-8920',
      location: 'Remote • Worldwide',
      country: 'United States',
      city: 'Remote',
      linkedinUrl: 'https://linkedin.com/in/demo-careerpilot',
      githubUrl: 'https://github.com/demo-careerpilot',
      portfolioUrl: 'https://careerpilot.local',
      yearsExperience: 4,
      educationLevel: "Bachelor's Degree in Computer Science",
      skills: [
        'TypeScript',
        'React',
        'Node.js',
        'PostgreSQL',
        'SQL',
        'Tailwind CSS',
        'REST API',
        'Git',
        'Docker',
        'CI/CD',
        'Testing',
      ],
      education: [
        {
          id: 'edu-demo-1',
          degree: 'B.S. Computer Science',
          institution: 'National University of Sciences & Technology',
          field: 'Software Engineering',
          startYear: '2018',
          endYear: '2022',
          grade: '3.7 GPA',
        },
      ],
      experience: [
        {
          id: 'exp-demo-1',
          role: 'Full-Stack Software Engineer',
          company: 'Northstar Digital Labs',
          location: 'Remote',
          startDate: '2023-03',
          endDate: '',
          current: true,
          summary: 'Led frontend and API delivery for SaaS analytics workflows.',
          highlights: [
            'Reduced dashboard P95 load latency by 41% via query optimization and React code splitting.',
            'Built automated CI/CD test pipelines achieving 92% critical-path test coverage.',
          ],
        },
        {
          id: 'exp-demo-2',
          role: 'Junior Web Developer',
          company: 'Vertex Cloud Systems',
          location: 'Hybrid',
          startDate: '2022-01',
          endDate: '2023-02',
          current: false,
          summary: 'Developed TypeScript customer portals and PostgreSQL reporting endpoints.',
          highlights: [
            'Shipped 14 production releases with zero customer-facing rollbacks.',
          ],
        },
      ],
      certifications: [
        {
          id: 'cert-demo-1',
          name: 'AWS Certified Cloud Practitioner',
          issuer: 'Amazon Web Services',
          year: '2024',
        },
      ],
      projects: [
        {
          id: 'proj-demo-1',
          name: 'PulseMetrics Telemetry UI',
          role: 'Lead Engineer',
          description: 'Real-time operational analytics dashboard with PostgreSQL time-series aggregation.',
          technologies: ['React', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
        },
      ],
      preferredRoles: ['Full-Stack Engineer', 'Frontend Engineer', 'Software Engineer'],
      preferredCountries: ['United States', 'United Kingdom', 'Germany', 'Canada', 'Worldwide'],
      preferredLocations: ['Remote', 'London', 'Berlin'],
      employmentPreferences: ['remote', 'hybrid', 'full-time'],
      salaryMin: 85000,
      salaryMax: 135000,
      salaryCurrency: 'USD',
      searchPreferences: { workMode: 'remote' },
      updatedAt: now,
    },
    resumes: [],
    savedJobs: [],
    applications: [
      {
        id: 'app-demo-1',
        userId: DEMO_USER_ID,
        resumeId: null,
        jobTitle: 'Senior Frontend Engineer (Demo Record)',
        company: 'Example Demo Corp',
        companyUrl: 'https://example.com',
        location: 'Remote',
        workMode: 'remote',
        salaryRange: '$110,000 – $135,000',
        applyUrl: 'https://example.com/careers',
        provider: 'manual',
        status: 'interview',
        appliedAt: fiveDaysAgo,
        followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
        reminderNote: 'Prepare system design architecture walkthrough',
        recruiterName: 'Jordan Lee',
        recruiterEmail: 'recruiting@example.com',
        recruiterRole: 'Technical Recruiter',
        notes: 'Demo application record stored locally. Create a real account to sync to Supabase cloud.',
        matchScore: 86,
        history: [
          { status: 'saved', at: fiveDaysAgo, note: 'Shortlisted role' },
          { status: 'applied', at: fiveDaysAgo, note: 'Submitted tailored CV' },
          { status: 'interview', at: twoDaysAgo, note: 'Invited to technical screen' },
        ],
        createdAt: fiveDaysAgo,
        updatedAt: twoDaysAgo,
      },
    ],
    coverLetters: [],
    notifications: [
      {
        id: 'notif-demo-1',
        userId: DEMO_USER_ID,
        type: 'info',
        title: 'Local Demo Mode Active',
        message:
          'You are exploring CareerPilot AI in local browser demo mode. Register a real account anytime to persist data across devices in Supabase.',
        actionUrl: '/auth/signup',
        isRead: false,
        createdAt: now,
      },
    ],
    savedSearches: [
      {
        id: 'search-demo-1',
        userId: DEMO_USER_ID,
        name: 'Remote React & TypeScript Roles',
        filters: { query: 'React TypeScript', workMode: 'remote', sort: 'date' },
        alertEnabled: true,
        alertFrequency: 'daily',
        lastRunAt: now,
        createdAt: twoDaysAgo,
      },
    ],
    preferences: {
      userId: DEMO_USER_ID,
      theme: 'system',
      emailAlerts: true,
      followUpReminders: true,
      weeklyDigest: true,
      profileDiscoverable: false,
      aiTone: 'executive',
      defaultCurrency: 'USD',
    },
    activityLogs: [
      {
        id: 'act-demo-1',
        userId: DEMO_USER_ID,
        category: 'profile',
        title: 'Demo workspace initialized',
        detail: 'Upload a PDF or DOCX resume in Resume Lab to run real parsing and ATS analysis.',
        createdAt: now,
      },
    ],
  };
}

function readDemoStore(): DemoStore {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoStore;
  } catch {
    // ignore corrupted localStorage
  }
  const fresh = createInitialDemoStore();
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

function writeDemoStore(store: DemoStore): void {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
}

function isDemo(userId: string): boolean {
  return !supabase || userId === DEMO_USER_ID;
}

export function calculateProfileCompleteness(profile: UserProfile | null): {
  percent: number;
  missingItems: string[];
} {
  if (!profile) return { percent: 0, missingItems: ['Complete your profile details'] };
  const checks: Array<{ ok: boolean; weight: number; label: string }> = [
    { ok: Boolean(profile.fullName.trim()), weight: 10, label: 'Full name' },
    { ok: Boolean(profile.headline.trim()), weight: 10, label: 'Professional headline' },
    { ok: profile.summary.trim().length >= 40, weight: 12, label: 'Professional summary' },
    { ok: Boolean(profile.phone.trim() || profile.location.trim()), weight: 8, label: 'Contact & location' },
    { ok: profile.skills.length >= 4, weight: 16, label: 'At least 4 verified skills' },
    { ok: profile.experience.length >= 1, weight: 14, label: 'Work experience' },
    { ok: profile.education.length >= 1, weight: 10, label: 'Education' },
    { ok: profile.preferredRoles.length >= 1, weight: 10, label: 'Preferred job roles' },
    { ok: Boolean(profile.salaryMin || profile.preferredCountries.length >= 1), weight: 10, label: 'Target locations & salary' },
  ];
  const percent = checks.reduce((acc, c) => acc + (c.ok ? c.weight : 0), 0);
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);
  return { percent, missingItems };
}

// =============================================================================
// PROFILE
// =============================================================================

function mapProfileRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    fullName: String(row.full_name || ''),
    email: String(row.email || ''),
    headline: String(row.headline || ''),
    summary: String(row.summary || ''),
    phone: String(row.phone || ''),
    location: String(row.location || ''),
    country: String(row.country || ''),
    city: String(row.city || ''),
    linkedinUrl: String(row.linkedin_url || ''),
    githubUrl: String(row.github_url || ''),
    portfolioUrl: String(row.portfolio_url || ''),
    yearsExperience: Number(row.years_experience || 0),
    educationLevel: String(row.education_level || ''),
    skills: (row.skills as string[]) || [],
    education: (row.education as UserProfile['education']) || [],
    experience: (row.experience as UserProfile['experience']) || [],
    certifications: (row.certifications as UserProfile['certifications']) || [],
    projects: (row.projects as UserProfile['projects']) || [],
    preferredRoles: (row.preferred_roles as string[]) || [],
    preferredCountries: (row.preferred_countries as string[]) || [],
    preferredLocations: (row.preferred_locations as string[]) || [],
    employmentPreferences: (row.employment_preferences as string[]) || [],
    salaryMin: row.salary_min !== null && row.salary_min !== undefined ? Number(row.salary_min) : null,
    salaryMax: row.salary_max !== null && row.salary_max !== undefined ? Number(row.salary_max) : null,
    salaryCurrency: String(row.salary_currency || 'USD'),
    searchPreferences: (row.search_preferences as Record<string, unknown>) || {},
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function getProfile(userId: string, email = '', fullName = ''): Promise<UserProfile> {
  if (isDemo(userId)) {
    return readDemoStore().profile;
  }

  const { data, error } = await supabase!
    .from('cp_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (data) return mapProfileRow(data);

  // Lazy bootstrap if profile row does not yet exist
  const fresh = defaultProfile(userId, email, fullName);
  const { data: inserted, error: insertErr } = await supabase!
    .from('cp_profiles')
    .upsert({
      id: userId,
      full_name: fullName,
      email,
    })
    .select('*')
    .single();

  if (insertErr) return fresh;
  return mapProfileRow(inserted);
}

export async function upsertProfile(profile: UserProfile): Promise<UserProfile> {
  if (isDemo(profile.id)) {
    const store = readDemoStore();
    store.profile = { ...profile, updatedAt: new Date().toISOString() };
    writeDemoStore(store);
    return store.profile;
  }

  const payload = {
    id: profile.id,
    full_name: profile.fullName,
    email: profile.email,
    headline: profile.headline,
    summary: profile.summary,
    phone: profile.phone,
    location: profile.location,
    country: profile.country,
    city: profile.city,
    linkedin_url: profile.linkedinUrl,
    github_url: profile.githubUrl,
    portfolio_url: profile.portfolioUrl,
    years_experience: profile.yearsExperience,
    education_level: profile.educationLevel,
    skills: profile.skills,
    education: profile.education,
    experience: profile.experience,
    certifications: profile.certifications,
    projects: profile.projects,
    preferred_roles: profile.preferredRoles,
    preferred_countries: profile.preferredCountries,
    preferred_locations: profile.preferredLocations,
    employment_preferences: profile.employmentPreferences,
    salary_min: profile.salaryMin,
    salary_max: profile.salaryMax,
    salary_currency: profile.salaryCurrency,
    search_preferences: profile.searchPreferences,
  };

  const { data, error } = await supabase!
    .from('cp_profiles')
    .upsert(payload)
    .select('*')
    .single();

  if (error) throw error;
  await logActivity(profile.id, 'profile', 'Updated career profile', 'Profile skills and preferences synced.');
  return mapProfileRow(data);
}

// =============================================================================
// RESUMES (Private Storage + Metadata)
// =============================================================================

function mapResumeRow(row: Record<string, unknown>): ResumeRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title),
    versionLabel: String(row.version_label || 'v1.0'),
    fileName: String(row.file_name),
    fileType: (row.file_type === 'docx' ? 'docx' : 'pdf'),
    fileSize: Number(row.file_size || 0),
    storagePath: row.storage_path ? String(row.storage_path) : null,
    isPrimary: Boolean(row.is_primary),
    rawText: String(row.raw_text || ''),
    parsedData: (row.parsed_data as ParsedResumeData) || ({} as ParsedResumeData),
    qualityScore: Number(row.quality_score || 0),
    atsScore: Number(row.ats_score || 0),
    missingSkills: (row.missing_skills as string[]) || [],
    recommendations: (row.recommendations as ResumeRecommendation[]) || [],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listResumes(userId: string): Promise<ResumeRecord[]> {
  if (isDemo(userId)) {
    return readDemoStore().resumes;
  }
  const { data, error } = await supabase!
    .from('cp_resumes')
    .select('*')
    .eq('user_id', userId)
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapResumeRow);
}

export async function createResumeRecord(params: {
  userId: string;
  file: File;
  title: string;
  versionLabel: string;
  fileType: 'pdf' | 'docx';
  rawText: string;
  parsedData: ParsedResumeData;
  qualityScore: number;
  atsScore: number;
  missingSkills: string[];
  recommendations: ResumeRecommendation[];
  setPrimary?: boolean;
}): Promise<ResumeRecord> {
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

  if (isDemo(params.userId)) {
    const store = readDemoStore();
    const shouldBePrimary = params.setPrimary || store.resumes.length === 0;
    if (shouldBePrimary) {
      store.resumes = store.resumes.map((r) => ({ ...r, isPrimary: false }));
    }
    const now = new Date().toISOString();
    const record: ResumeRecord = {
      id: `res-${crypto.randomUUID()}`,
      userId: params.userId,
      title: params.title,
      versionLabel: params.versionLabel,
      fileName: params.file.name,
      fileType: params.fileType,
      fileSize: params.file.size,
      storagePath: null,
      isPrimary: shouldBePrimary,
      rawText: params.rawText,
      parsedData: params.parsedData,
      qualityScore: params.qualityScore,
      atsScore: params.atsScore,
      missingSkills: params.missingSkills,
      recommendations: params.recommendations,
      createdAt: now,
      updatedAt: now,
    };
    store.resumes.unshift(record);
    store.activityLogs.unshift({
      id: `act-${crypto.randomUUID()}`,
      userId: params.userId,
      category: 'resume',
      title: `Uploaded resume: ${params.title}`,
      detail: `Quality ${params.qualityScore}/100 • ATS ${params.atsScore}/100`,
      createdAt: now,
    });
    writeDemoStore(store);
    return record;
  }

  const storagePath = `${params.userId}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadErr } = await supabase!.storage
    .from(RESUME_BUCKET)
    .upload(storagePath, params.file, {
      cacheControl: '3600',
      upsert: false,
      contentType:
        params.fileType === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

  if (uploadErr) {
    throw new Error(`Private storage upload failed: ${uploadErr.message}`);
  }

  const existing = await listResumes(params.userId);
  const shouldBePrimary = params.setPrimary || existing.length === 0;
  if (shouldBePrimary && existing.length > 0) {
    await supabase!
      .from('cp_resumes')
      .update({ is_primary: false })
      .eq('user_id', params.userId);
  }

  const { data, error } = await supabase!
    .from('cp_resumes')
    .insert({
      user_id: params.userId,
      title: params.title,
      version_label: params.versionLabel,
      file_name: params.file.name,
      file_type: params.fileType,
      file_size: params.file.size,
      storage_path: storagePath,
      is_primary: shouldBePrimary,
      raw_text: params.rawText,
      parsed_data: params.parsedData,
      quality_score: params.qualityScore,
      ats_score: params.atsScore,
      missing_skills: params.missingSkills,
      recommendations: params.recommendations,
    })
    .select('*')
    .single();

  if (error) {
    await supabase!.storage.from(RESUME_BUCKET).remove([storagePath]);
    throw error;
  }

  await logActivity(
    params.userId,
    'resume',
    `Uploaded ${params.title} (${params.versionLabel})`,
    `ATS Score: ${params.atsScore}/100 • Quality: ${params.qualityScore}/100`
  );
  return mapResumeRow(data);
}

export async function replaceResumeRecord(params: {
  existing: ResumeRecord;
  file: File;
  fileType: 'pdf' | 'docx';
  rawText: string;
  parsedData: ParsedResumeData;
  qualityScore: number;
  atsScore: number;
  missingSkills: string[];
  recommendations: ResumeRecommendation[];
}): Promise<ResumeRecord> {
  const { existing } = params;
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

  if (isDemo(existing.userId)) {
    const store = readDemoStore();
    const now = new Date().toISOString();
    store.resumes = store.resumes.map((r) =>
      r.id === existing.id
        ? {
            ...r,
            fileName: params.file.name,
            fileType: params.fileType,
            fileSize: params.file.size,
            rawText: params.rawText,
            parsedData: params.parsedData,
            qualityScore: params.qualityScore,
            atsScore: params.atsScore,
            missingSkills: params.missingSkills,
            recommendations: params.recommendations,
            updatedAt: now,
          }
        : r
    );
    writeDemoStore(store);
    return store.resumes.find((r) => r.id === existing.id)!;
  }

  const newPath = `${existing.userId}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadErr } = await supabase!.storage.from(RESUME_BUCKET).upload(newPath, params.file, {
    upsert: true,
    contentType:
      params.fileType === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  if (uploadErr) throw uploadErr;

  const { data, error } = await supabase!
    .from('cp_resumes')
    .update({
      file_name: params.file.name,
      file_type: params.fileType,
      file_size: params.file.size,
      storage_path: newPath,
      raw_text: params.rawText,
      parsed_data: params.parsedData,
      quality_score: params.qualityScore,
      ats_score: params.atsScore,
      missing_skills: params.missingSkills,
      recommendations: params.recommendations,
    })
    .eq('id', existing.id)
    .eq('user_id', existing.userId)
    .select('*')
    .single();

  if (error) {
    await supabase!.storage.from(RESUME_BUCKET).remove([newPath]);
    throw error;
  }

  if (existing.storagePath) {
    await supabase!.storage.from(RESUME_BUCKET).remove([existing.storagePath]);
  }

  await logActivity(existing.userId, 'resume', `Replaced resume file for ${existing.title}`, `New ATS Score: ${params.atsScore}/100`);
  return mapResumeRow(data);
}

export async function setPrimaryResume(userId: string, resumeId: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.resumes = store.resumes.map((r) => ({ ...r, isPrimary: r.id === resumeId }));
    writeDemoStore(store);
    return;
  }
  await supabase!.from('cp_resumes').update({ is_primary: false }).eq('user_id', userId);
  const { error } = await supabase!
    .from('cp_resumes')
    .update({ is_primary: true })
    .eq('id', resumeId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function deleteResume(resume: ResumeRecord): Promise<void> {
  if (isDemo(resume.userId)) {
    const store = readDemoStore();
    store.resumes = store.resumes.filter((r) => r.id !== resume.id);
    writeDemoStore(store);
    return;
  }
  if (resume.storagePath) {
    await supabase!.storage.from(RESUME_BUCKET).remove([resume.storagePath]);
  }
  const { error } = await supabase!
    .from('cp_resumes')
    .delete()
    .eq('id', resume.id)
    .eq('user_id', resume.userId);
  if (error) throw error;
}

export async function getPrivateResumeSignedUrl(storagePath: string): Promise<string | null> {
  if (!supabase || !storagePath) return null;
  const { data, error } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(storagePath, 300);
  if (error) throw error;
  return data.signedUrl;
}

// =============================================================================
// SAVED JOBS
// =============================================================================

function mapSavedJobRow(row: Record<string, unknown>): SavedJobRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    jobExternalId: String(row.job_external_id),
    provider: String(row.provider),
    jobSnapshot: row.job_snapshot as JobListing,
    matchScore: Number(row.match_score || 0),
    notes: String(row.notes || ''),
    createdAt: String(row.created_at),
  };
}

export async function listSavedJobs(userId: string): Promise<SavedJobRecord[]> {
  if (isDemo(userId)) return readDemoStore().savedJobs;
  const { data, error } = await supabase!
    .from('cp_saved_jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapSavedJobRow);
}

export async function saveJobForUser(userId: string, job: JobListing, matchScore: number): Promise<SavedJobRecord> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    const existing = store.savedJobs.find(
      (s) => s.provider === job.provider && s.jobExternalId === job.externalId
    );
    if (existing) return existing;
    const rec: SavedJobRecord = {
      id: `sj-${crypto.randomUUID()}`,
      userId,
      jobExternalId: job.externalId,
      provider: job.provider,
      jobSnapshot: job,
      matchScore,
      notes: '',
      createdAt: new Date().toISOString(),
    };
    store.savedJobs.unshift(rec);
    writeDemoStore(store);
    return rec;
  }

  const { data, error } = await supabase!
    .from('cp_saved_jobs')
    .upsert(
      {
        user_id: userId,
        job_external_id: job.externalId,
        provider: job.provider,
        job_snapshot: job,
        match_score: matchScore,
      },
      { onConflict: 'user_id,provider,job_external_id' }
    )
    .select('*')
    .single();
  if (error) throw error;
  await logActivity(userId, 'job', `Saved job: ${job.title}`, `${job.company} (${matchScore}% match)`);
  return mapSavedJobRow(data);
}

export async function removeSavedJob(userId: string, provider: string, jobExternalId: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.savedJobs = store.savedJobs.filter(
      (s) => !(s.provider === provider && s.jobExternalId === jobExternalId)
    );
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase!
    .from('cp_saved_jobs')
    .delete()
    .eq('user_id', userId)
    .eq('provider', provider)
    .eq('job_external_id', jobExternalId);
  if (error) throw error;
}

// =============================================================================
// APPLICATIONS TRACKER
// =============================================================================

function mapApplicationRow(row: Record<string, unknown>): ApplicationRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    resumeId: row.resume_id ? String(row.resume_id) : null,
    jobTitle: String(row.job_title),
    company: String(row.company),
    companyUrl: String(row.company_url || ''),
    location: String(row.location || ''),
    workMode: String(row.work_mode || 'remote'),
    salaryRange: String(row.salary_range || ''),
    applyUrl: String(row.apply_url || ''),
    provider: String(row.provider || 'manual'),
    status: row.status as ApplicationStatus,
    appliedAt: row.applied_at ? String(row.applied_at) : null,
    followUpDate: row.follow_up_date ? String(row.follow_up_date) : null,
    reminderNote: String(row.reminder_note || ''),
    recruiterName: String(row.recruiter_name || ''),
    recruiterEmail: String(row.recruiter_email || ''),
    recruiterRole: String(row.recruiter_role || ''),
    notes: String(row.notes || ''),
    matchScore: Number(row.match_score || 0),
    history: (row.history as ApplicationRecord['history']) || [],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listApplications(userId: string): Promise<ApplicationRecord[]> {
  if (isDemo(userId)) return readDemoStore().applications;
  const { data, error } = await supabase!
    .from('cp_applications')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapApplicationRow);
}

export async function createApplication(
  userId: string,
  input: Partial<ApplicationRecord> & { jobTitle: string; company: string }
): Promise<ApplicationRecord> {
  const now = new Date().toISOString();
  const status: ApplicationStatus = input.status || 'saved';
  const history = [{ status, at: now, note: 'Application created' }];

  if (isDemo(userId)) {
    const store = readDemoStore();
    const rec: ApplicationRecord = {
      id: `app-${crypto.randomUUID()}`,
      userId,
      resumeId: input.resumeId ?? null,
      jobTitle: input.jobTitle,
      company: input.company,
      companyUrl: input.companyUrl || '',
      location: input.location || 'Remote',
      workMode: input.workMode || 'remote',
      salaryRange: input.salaryRange || '',
      applyUrl: input.applyUrl || '',
      provider: input.provider || 'manual',
      status,
      appliedAt: status === 'applied' ? now : input.appliedAt ?? null,
      followUpDate: input.followUpDate ?? null,
      reminderNote: input.reminderNote || '',
      recruiterName: input.recruiterName || '',
      recruiterEmail: input.recruiterEmail || '',
      recruiterRole: input.recruiterRole || '',
      notes: input.notes || '',
      matchScore: input.matchScore ?? 0,
      history,
      createdAt: now,
      updatedAt: now,
    };
    store.applications.unshift(rec);
    store.activityLogs.unshift({
      id: `act-${crypto.randomUUID()}`,
      userId,
      category: 'application',
      title: `Tracked ${input.jobTitle} at ${input.company}`,
      detail: `Status: ${status}`,
      createdAt: now,
    });
    writeDemoStore(store);
    return rec;
  }

  const { data, error } = await supabase!
    .from('cp_applications')
    .insert({
      user_id: userId,
      resume_id: input.resumeId ?? null,
      job_title: input.jobTitle,
      company: input.company,
      company_url: input.companyUrl || '',
      location: input.location || '',
      work_mode: input.workMode || 'remote',
      salary_range: input.salaryRange || '',
      apply_url: input.applyUrl || '',
      provider: input.provider || 'manual',
      status,
      applied_at: status === 'applied' ? now : input.appliedAt ?? null,
      follow_up_date: input.followUpDate || null,
      reminder_note: input.reminderNote || '',
      recruiter_name: input.recruiterName || '',
      recruiter_email: input.recruiterEmail || '',
      recruiter_role: input.recruiterRole || '',
      notes: input.notes || '',
      match_score: input.matchScore ?? 0,
      history,
    })
    .select('*')
    .single();
  if (error) throw error;
  await logActivity(userId, 'application', `Tracked ${input.jobTitle} at ${input.company}`, `Status: ${status}`);
  return mapApplicationRow(data);
}

export async function updateApplication(
  userId: string,
  id: string,
  patch: Partial<ApplicationRecord>,
  existing?: ApplicationRecord
): Promise<ApplicationRecord> {
  const now = new Date().toISOString();
  const nextHistory = existing ? [...existing.history] : [];
  if (patch.status && existing && patch.status !== existing.status) {
    nextHistory.push({ status: patch.status, at: now, note: `Moved to ${patch.status}` });
  }
  const appliedAt =
    patch.status === 'applied' && !existing?.appliedAt ? now : patch.appliedAt ?? existing?.appliedAt ?? null;

  if (isDemo(userId)) {
    const store = readDemoStore();
    let updated: ApplicationRecord | undefined;
    store.applications = store.applications.map((a) => {
      if (a.id !== id) return a;
      updated = {
        ...a,
        ...patch,
        appliedAt,
        history: patch.history ?? nextHistory,
        updatedAt: now,
      };
      return updated;
    });
    writeDemoStore(store);
    if (!updated) throw new Error('Application not found');
    return updated;
  }

  const dbPatch: Record<string, unknown> = {};
  if (patch.jobTitle !== undefined) dbPatch.job_title = patch.jobTitle;
  if (patch.company !== undefined) dbPatch.company = patch.company;
  if (patch.companyUrl !== undefined) dbPatch.company_url = patch.companyUrl;
  if (patch.location !== undefined) dbPatch.location = patch.location;
  if (patch.workMode !== undefined) dbPatch.work_mode = patch.workMode;
  if (patch.salaryRange !== undefined) dbPatch.salary_range = patch.salaryRange;
  if (patch.applyUrl !== undefined) dbPatch.apply_url = patch.applyUrl;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (appliedAt !== undefined) dbPatch.applied_at = appliedAt;
  if (patch.followUpDate !== undefined) dbPatch.follow_up_date = patch.followUpDate || null;
  if (patch.reminderNote !== undefined) dbPatch.reminder_note = patch.reminderNote;
  if (patch.recruiterName !== undefined) dbPatch.recruiter_name = patch.recruiterName;
  if (patch.recruiterEmail !== undefined) dbPatch.recruiter_email = patch.recruiterEmail;
  if (patch.recruiterRole !== undefined) dbPatch.recruiter_role = patch.recruiterRole;
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;
  if (patch.resumeId !== undefined) dbPatch.resume_id = patch.resumeId;
  if (patch.matchScore !== undefined) dbPatch.match_score = patch.matchScore;
  dbPatch.history = patch.history ?? nextHistory;

  const { data, error } = await supabase!
    .from('cp_applications')
    .update(dbPatch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw error;
  if (patch.status && existing && patch.status !== existing.status) {
    await logActivity(userId, 'application', `${existing.jobTitle} → ${patch.status.toUpperCase()}`, existing.company);
  }
  return mapApplicationRow(data);
}

export async function deleteApplication(userId: string, id: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.applications = store.applications.filter((a) => a.id !== id);
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase!.from('cp_applications').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
}

export function exportApplicationsCsv(applications: ApplicationRecord[]): string {
  const headers = [
    'Job Title',
    'Company',
    'Status',
    'Location',
    'Work Mode',
    'Salary Range',
    'Match Score',
    'Applied Date',
    'Follow-Up Date',
    'Recruiter Name',
    'Recruiter Email',
    'Apply URL',
    'Notes',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = applications.map((a) =>
    [
      a.jobTitle,
      a.company,
      a.status,
      a.location,
      a.workMode,
      a.salaryRange,
      `${a.matchScore}%`,
      a.appliedAt ? a.appliedAt.slice(0, 10) : '',
      a.followUpDate || '',
      a.recruiterName,
      a.recruiterEmail,
      a.applyUrl,
      a.notes,
    ]
      .map(esc)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

// =============================================================================
// COVER LETTERS
// =============================================================================

function mapCoverLetterRow(row: Record<string, unknown>): CoverLetterRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    applicationId: row.application_id ? String(row.application_id) : null,
    resumeId: row.resume_id ? String(row.resume_id) : null,
    title: String(row.title),
    company: String(row.company || ''),
    jobTitle: String(row.job_title || ''),
    tone: String(row.tone || 'executive'),
    content: String(row.content),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listCoverLetters(userId: string): Promise<CoverLetterRecord[]> {
  if (isDemo(userId)) return readDemoStore().coverLetters;
  const { data, error } = await supabase!
    .from('cp_cover_letters')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapCoverLetterRow);
}

export async function saveCoverLetter(
  userId: string,
  input: { title: string; company: string; jobTitle: string; tone: string; content: string; resumeId?: string | null }
): Promise<CoverLetterRecord> {
  const now = new Date().toISOString();
  if (isDemo(userId)) {
    const store = readDemoStore();
    const rec: CoverLetterRecord = {
      id: `cl-${crypto.randomUUID()}`,
      userId,
      applicationId: null,
      resumeId: input.resumeId ?? null,
      title: input.title,
      company: input.company,
      jobTitle: input.jobTitle,
      tone: input.tone,
      content: input.content,
      createdAt: now,
      updatedAt: now,
    };
    store.coverLetters.unshift(rec);
    writeDemoStore(store);
    return rec;
  }

  const { data, error } = await supabase!
    .from('cp_cover_letters')
    .insert({
      user_id: userId,
      resume_id: input.resumeId ?? null,
      title: input.title,
      company: input.company,
      job_title: input.jobTitle,
      tone: input.tone,
      content: input.content,
    })
    .select('*')
    .single();
  if (error) throw error;
  await logActivity(userId, 'ai', `Saved cover letter: ${input.title}`, input.company);
  return mapCoverLetterRow(data);
}

export async function deleteCoverLetter(userId: string, id: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.coverLetters = store.coverLetters.filter((c) => c.id !== id);
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase!.from('cp_cover_letters').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
}

// =============================================================================
// NOTIFICATIONS & SAVED SEARCHES & PREFERENCES & ACTIVITY
// =============================================================================

export async function listNotifications(userId: string): Promise<NotificationRecord[]> {
  if (isDemo(userId)) return readDemoStore().notifications;
  const { data, error } = await supabase!
    .from('cp_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    type: row.type as NotificationRecord['type'],
    title: String(row.title),
    message: String(row.message),
    actionUrl: row.action_url ? String(row.action_url) : null,
    isRead: Boolean(row.is_read),
    createdAt: String(row.created_at),
  }));
}

export async function markNotificationRead(userId: string, id: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.notifications = store.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n));
    writeDemoStore(store);
    return;
  }
  await supabase!.from('cp_notifications').update({ is_read: true }).eq('id', id).eq('user_id', userId);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.notifications = store.notifications.map((n) => ({ ...n, isRead: true }));
    writeDemoStore(store);
    return;
  }
  await supabase!.from('cp_notifications').update({ is_read: true }).eq('user_id', userId);
}

export async function listSavedSearches(userId: string): Promise<SavedSearchRecord[]> {
  if (isDemo(userId)) return readDemoStore().savedSearches;
  const { data, error } = await supabase!
    .from('cp_saved_searches')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    name: String(r.name),
    filters: (r.filters as JobSearchFilters) || {},
    alertEnabled: Boolean(r.alert_enabled),
    alertFrequency: (r.alert_frequency as SavedSearchRecord['alertFrequency']) || 'daily',
    lastRunAt: r.last_run_at ? String(r.last_run_at) : null,
    createdAt: String(r.created_at),
  }));
}

export async function createSavedSearch(
  userId: string,
  name: string,
  filters: JobSearchFilters,
  alertFrequency: SavedSearchRecord['alertFrequency'] = 'daily'
): Promise<SavedSearchRecord> {
  const now = new Date().toISOString();
  if (isDemo(userId)) {
    const store = readDemoStore();
    const rec: SavedSearchRecord = {
      id: `ss-${crypto.randomUUID()}`,
      userId,
      name,
      filters,
      alertEnabled: true,
      alertFrequency,
      lastRunAt: now,
      createdAt: now,
    };
    store.savedSearches.unshift(rec);
    writeDemoStore(store);
    return rec;
  }

  const { data, error } = await supabase!
    .from('cp_saved_searches')
    .insert({
      user_id: userId,
      name,
      filters,
      alert_enabled: true,
      alert_frequency: alertFrequency,
      last_run_at: now,
    })
    .select('*')
    .single();
  if (error) throw error;
  return {
    id: String(data.id),
    userId: String(data.user_id),
    name: String(data.name),
    filters: (data.filters as JobSearchFilters) || {},
    alertEnabled: Boolean(data.alert_enabled),
    alertFrequency: data.alert_frequency as SavedSearchRecord['alertFrequency'],
    lastRunAt: data.last_run_at ? String(data.last_run_at) : null,
    createdAt: String(data.created_at),
  };
}

export async function toggleSavedSearchAlert(userId: string, id: string, alertEnabled: boolean): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.savedSearches = store.savedSearches.map((s) => (s.id === id ? { ...s, alertEnabled } : s));
    writeDemoStore(store);
    return;
  }
  await supabase!.from('cp_saved_searches').update({ alert_enabled: alertEnabled }).eq('id', id).eq('user_id', userId);
}

export async function deleteSavedSearch(userId: string, id: string): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.savedSearches = store.savedSearches.filter((s) => s.id !== id);
    writeDemoStore(store);
    return;
  }
  await supabase!.from('cp_saved_searches').delete().eq('id', id).eq('user_id', userId);
}

export async function getPreferences(userId: string): Promise<UserPreferences> {
  if (isDemo(userId)) return readDemoStore().preferences;
  const { data } = await supabase!
    .from('cp_user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!data) {
    return {
      userId,
      theme: 'system',
      emailAlerts: true,
      followUpReminders: true,
      weeklyDigest: true,
      profileDiscoverable: false,
      aiTone: 'executive',
      defaultCurrency: 'USD',
    };
  }
  return {
    userId,
    theme: (data.theme as UserPreferences['theme']) || 'system',
    emailAlerts: Boolean(data.email_alerts),
    followUpReminders: Boolean(data.follow_up_reminders),
    weeklyDigest: Boolean(data.weekly_digest),
    profileDiscoverable: Boolean(data.profile_discoverable),
    aiTone: (data.ai_tone as UserPreferences['aiTone']) || 'executive',
    defaultCurrency: String(data.default_currency || 'USD'),
  };
}

export async function savePreferences(prefs: UserPreferences): Promise<UserPreferences> {
  if (isDemo(prefs.userId)) {
    const store = readDemoStore();
    store.preferences = prefs;
    writeDemoStore(store);
    return prefs;
  }
  const { error } = await supabase!.from('cp_user_preferences').upsert({
    user_id: prefs.userId,
    theme: prefs.theme,
    email_alerts: prefs.emailAlerts,
    follow_up_reminders: prefs.followUpReminders,
    weekly_digest: prefs.weeklyDigest,
    profile_discoverable: prefs.profileDiscoverable,
    ai_tone: prefs.aiTone,
    default_currency: prefs.defaultCurrency,
  });
  if (error) throw error;
  return prefs;
}

export async function listActivityLogs(userId: string): Promise<ActivityLogRecord[]> {
  if (isDemo(userId)) return readDemoStore().activityLogs.slice(0, 25);
  const { data, error } = await supabase!
    .from('cp_activity_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) return [];
  return (data ?? []).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    category: r.category as ActivityLogRecord['category'],
    title: String(r.title),
    detail: String(r.detail || ''),
    createdAt: String(r.created_at),
  }));
}

export async function logActivity(
  userId: string,
  category: ActivityLogRecord['category'],
  title: string,
  detail = ''
): Promise<void> {
  if (isDemo(userId)) {
    const store = readDemoStore();
    store.activityLogs.unshift({
      id: `act-${crypto.randomUUID()}`,
      userId,
      category,
      title,
      detail,
      createdAt: new Date().toISOString(),
    });
    store.activityLogs = store.activityLogs.slice(0, 50);
    writeDemoStore(store);
    return;
  }
  await supabase!.from('cp_activity_logs').insert({
    user_id: userId,
    category,
    title,
    detail,
  });
}

export async function exportAllUserData(userId: string): Promise<string> {
  const [profile, resumes, savedJobs, applications, coverLetters, savedSearches, preferences, activityLogs] =
    await Promise.all([
      getProfile(userId),
      listResumes(userId),
      listSavedJobs(userId),
      listApplications(userId),
      listCoverLetters(userId),
      listSavedSearches(userId),
      getPreferences(userId),
      listActivityLogs(userId),
    ]);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      platform: 'CAREERPILOT AI — Mobeen Digital Solutions',
      profile,
      resumes: resumes.map(({ rawText: _raw, ...meta }) => meta),
      savedJobs,
      applications,
      coverLetters,
      savedSearches,
      preferences,
      activityLogs,
    },
    null,
    2
  );
}

export async function purgeUserApplicationData(userId: string): Promise<void> {
  if (isDemo(userId)) {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    return;
  }
  const resumes = await listResumes(userId);
  const paths = resumes.map((r) => r.storagePath).filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await supabase!.storage.from(RESUME_BUCKET).remove(paths);
  }
  await Promise.all([
    supabase!.from('cp_cover_letters').delete().eq('user_id', userId),
    supabase!.from('cp_applications').delete().eq('user_id', userId),
    supabase!.from('cp_saved_jobs').delete().eq('user_id', userId),
    supabase!.from('cp_saved_searches').delete().eq('user_id', userId),
    supabase!.from('cp_notifications').delete().eq('user_id', userId),
    supabase!.from('cp_activity_logs').delete().eq('user_id', userId),
    supabase!.from('cp_resumes').delete().eq('user_id', userId),
    supabase!.from('cp_user_preferences').delete().eq('user_id', userId),
    supabase!.from('cp_profiles').delete().eq('id', userId),
  ]);
}
