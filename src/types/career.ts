export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';

export type ApplicationStatus =
  | 'saved'
  | 'preparing'
  | 'applied'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  field?: string;
  startYear?: string;
  endYear?: string;
  grade?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  summary?: string;
  highlights: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year?: string;
  credentialUrl?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role?: string;
  description: string;
  technologies: string[];
  url?: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  headline: string;
  summary: string;
  phone: string;
  location: string;
  country: string;
  city: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  yearsExperience: number;
  educationLevel: string;
  skills: string[];
  education: EducationItem[];
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  projects: ProjectItem[];
  preferredRoles: string[];
  preferredCountries: string[];
  preferredLocations: string[];
  employmentPreferences: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  searchPreferences: Record<string, unknown>;
  updatedAt?: string;
}

export interface ResumeRecommendation {
  id: string;
  category: 'ats' | 'impact' | 'skills' | 'structure' | 'contact';
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
}

export interface ParsedResumeData {
  contact: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
  summary: string;
  skills: string[];
  education: EducationItem[];
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  projects: ProjectItem[];
  suggestedTitles: string[];
  estimatedYearsExperience: number;
  wordCount: number;
  sectionsDetected: string[];
}

export interface ResumeRecord {
  id: string;
  userId: string;
  title: string;
  versionLabel: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  fileSize: number;
  storagePath: string | null;
  isPrimary: boolean;
  rawText: string;
  parsedData: ParsedResumeData;
  qualityScore: number;
  atsScore: number;
  missingSkills: string[];
  recommendations: ResumeRecommendation[];
  createdAt: string;
  updatedAt: string;
}

export interface JobListing {
  id: string;
  externalId: string;
  provider: 'remotive' | 'arbeitnow' | 'jobicy' | 'adzuna' | 'jsearch';
  providerLabel: string;
  isLiveSource: true;
  title: string;
  company: string;
  companyLogo?: string;
  companyUrl?: string;
  location: string;
  country: string;
  city: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency: string;
  salaryText?: string;
  description: string;
  descriptionSnippet: string;
  requiredSkills: string[];
  tags: string[];
  applyUrl: string;
  recruiterEmail?: string;
  postedAt: string;
}

export interface JobProviderStatus {
  id: string;
  label: string;
  status: 'live' | 'unconfigured' | 'error';
  count: number;
  note?: string;
}

export interface JobSearchFilters {
  query?: string;
  title?: string;
  country?: string;
  city?: string;
  workMode?: WorkMode | 'all';
  employmentType?: EmploymentType | 'all';
  experienceLevel?: ExperienceLevel | 'all';
  salaryMin?: number;
  company?: string;
  datePosted?: 'all' | '24h' | '7d' | '30d';
  provider?: string;
  sort?: 'relevance' | 'date';
  limit?: number;
}

export interface JobMatchBreakdown {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  locationScore: number;
  salaryScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  educationCompatibility: string;
  experienceCompatibility: string;
  locationCompatibility: string;
  salaryCompatibility: string;
  reasons: string[];
  improvements: string[];
}

export interface SavedJobRecord {
  id: string;
  userId: string;
  jobExternalId: string;
  provider: string;
  jobSnapshot: JobListing;
  matchScore: number;
  notes: string;
  createdAt: string;
}

export interface ApplicationHistoryEntry {
  status: ApplicationStatus;
  at: string;
  note?: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  resumeId: string | null;
  jobTitle: string;
  company: string;
  companyUrl: string;
  location: string;
  workMode: string;
  salaryRange: string;
  applyUrl: string;
  provider: string;
  status: ApplicationStatus;
  appliedAt: string | null;
  followUpDate: string | null;
  reminderNote: string;
  recruiterName: string;
  recruiterEmail: string;
  recruiterRole: string;
  notes: string;
  matchScore: number;
  history: ApplicationHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CoverLetterRecord {
  id: string;
  userId: string;
  applicationId: string | null;
  resumeId: string | null;
  title: string;
  company: string;
  jobTitle: string;
  tone: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: 'info' | 'reminder' | 'job_alert' | 'resume' | 'application';
  title: string;
  message: string;
  actionUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface SavedSearchRecord {
  id: string;
  userId: string;
  name: string;
  filters: JobSearchFilters;
  alertEnabled: boolean;
  alertFrequency: 'instant' | 'daily' | 'weekly';
  lastRunAt: string | null;
  createdAt: string;
}

export interface UserPreferences {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  emailAlerts: boolean;
  followUpReminders: boolean;
  weeklyDigest: boolean;
  profileDiscoverable: boolean;
  aiTone: 'executive' | 'confident' | 'concise' | 'warm';
  defaultCurrency: string;
}

export interface ActivityLogRecord {
  id: string;
  userId: string;
  category: 'resume' | 'job' | 'application' | 'ai' | 'profile' | 'interview';
  title: string;
  detail: string;
  createdAt: string;
}
