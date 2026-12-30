import type { JobListing, JobProviderStatus, JobSearchFilters, UserProfile } from '@/types/career';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export interface JobSearchResponse {
  jobs: JobListing[];
  total: number;
  providers: JobProviderStatus[];
  fetchedAt: string;
}

export async function searchLiveJobs(filters: JobSearchFilters): Promise<JobSearchResponse> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      params.set(key, String(value));
    }
  });

  const res = await fetch(apiUrl(`/api/jobs/search?${params.toString()}`), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Job search failed (${res.status})`);
  }

  return res.json();
}

export type AiAction =
  | 'analyze_cv'
  | 'match_job'
  | 'cover_letter'
  | 'recruiter_email'
  | 'interview_prep'
  | 'improve_summary'
  | 'chat';

export interface AiAssistResponse {
  action: AiAction;
  engine: string;
  model: string;
  llmConfigured: boolean;
  content: string;
  structured?: Record<string, unknown>;
  disclaimer: string;
}

export async function callAiAssistant(payload: {
  action: AiAction;
  profile: UserProfile | null;
  resumeText?: string;
  jobTitle?: string;
  company?: string;
  jobDescription?: string;
  recruiterName?: string;
  emailType?: 'application' | 'follow_up' | 'cold_outreach' | 'thank_you';
  tone?: 'executive' | 'confident' | 'concise' | 'warm';
  prompt?: string;
}): Promise<AiAssistResponse> {
  const body = {
    action: payload.action,
    candidate: {
      fullName: payload.profile?.fullName || undefined,
      headline: payload.profile?.headline || undefined,
      summary: payload.profile?.summary || undefined,
      location: payload.profile?.location || [payload.profile?.city, payload.profile?.country].filter(Boolean).join(', ') || undefined,
      yearsExperience: payload.profile?.yearsExperience,
      educationLevel: payload.profile?.educationLevel || undefined,
      skills: payload.profile?.skills ?? [],
      experience: (payload.profile?.experience ?? []).map((e) => ({
        role: e.role,
        company: e.company,
        duration: [e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' - '),
        highlights: e.highlights ?? [],
      })),
      education: (payload.profile?.education ?? []).map((ed) => ({
        degree: ed.degree,
        institution: ed.institution,
        year: ed.endYear,
      })),
      resumeText: payload.resumeText,
    },
    jobTitle: payload.jobTitle,
    company: payload.company,
    jobDescription: payload.jobDescription,
    recruiterName: payload.recruiterName,
    emailType: payload.emailType,
    tone: payload.tone,
    prompt: payload.prompt,
  };

  const res = await fetch(apiUrl('/api/ai/assist'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `AI assistant error (${res.status})`);
  }

  return res.json();
}

export interface HealthResponse {
  status: string;
  service: string;
  branding: string;
  timestamp: string;
  ai: {
    llmConfigured: boolean;
    activeEngine: string;
    model: string;
  };
  emailDelivery?: {
    mode?: 'production-verified' | 'development-onboarding' | 'unconfigured';
    resendApiKeyConfigured: boolean;
    senderConfigured: boolean;
    devOnboardingActive?: boolean;
    devOwnerRecipientConfigured?: boolean;
    productionSmtpConfigured?: boolean;
    senderName: string;
    authCallbackPath: string;
    resetPasswordPath: string;
    supabaseAuthHandlesVerification: boolean;
  };
  jobProviders: Record<string, string>;
  accountDeletionAdminReady: boolean;
}

export async function fetchSystemHealth(): Promise<HealthResponse> {
  const res = await fetch(apiUrl('/api/health'));
  if (!res.ok) throw new Error('Health endpoint unavailable');
  return res.json();
}

export async function requestServerAccountDeletion(accessToken: string): Promise<{ deleted: boolean; note?: string }> {
  const res = await fetch(apiUrl('/api/account/delete'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { deleted: false, note: data.error || 'Server admin deletion unavailable.' };
  }
  return { deleted: Boolean(data.deleted) };
}
