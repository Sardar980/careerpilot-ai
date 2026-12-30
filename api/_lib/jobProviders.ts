export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';

export interface NormalizedJob {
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

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express',
  'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'Kotlin', 'Swift', 'Go', 'Rust',
  'C#', '.NET', 'C++', 'PHP', 'Laravel', 'Ruby', 'Rails', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB',
  'Redis', 'GraphQL', 'REST', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD',
  'Git', 'Linux', 'Tailwind CSS', 'HTML', 'CSS', 'Figma', 'UI/UX', 'Product Management', 'Agile',
  'Scrum', 'Jira', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'NLP', 'LLM',
  'Data Science', 'Pandas', 'Spark', 'Tableau', 'Power BI', 'Excel', 'Cybersecurity', 'DevOps',
  'Microservices', 'Supabase', 'Firebase', 'Flutter', 'React Native', 'Android', 'iOS', 'QA',
  'Playwright', 'Cypress', 'Jest', 'Vitest', 'Selenium', 'Salesforce', 'HubSpot', 'SEO',
  'Marketing', 'Sales', 'Finance', 'Accounting', 'Project Management', 'Leadership', 'Communication',
];

export function stripHtml(input: string): string {
  return input
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(p|div|li|br|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractSkillsFromText(text: string, tags: string[] = []): string[] {
  const combined = `${text} ${tags.join(' ')}`.toLowerCase();
  const found = new Set<string>();
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#]|$)`, 'i');
    if (regex.test(combined)) {
      found.add(skill);
    }
  }
  for (const tag of tags) {
    const clean = tag.trim();
    if (clean.length >= 2 && clean.length <= 28 && !/remote|full.?time|part.?time/i.test(clean)) {
      found.add(clean);
    }
  }
  return Array.from(found).slice(0, 14);
}

export function extractRecruiterEmail(text: string): string | undefined {
  const match = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  if (!match) return undefined;
  const email = match[0].toLowerCase();
  if (email.includes('noreply') || email.includes('example.com') || email.includes('sentry')) {
    return undefined;
  }
  return email;
}

export function detectExperienceLevel(title: string, description: string): ExperienceLevel {
  const t = title.toLowerCase();
  const d = description.toLowerCase();
  if (/\b(intern|internship|junior|jr\.?|entry[- ]level|graduate|trainee|associate)\b/.test(t)) return 'entry';
  if (/\b(principal|staff|lead|head of|director|vp|chief|architect|manager)\b/.test(t)) return 'lead';
  if (/\b(senior|sr\.?|iii|iv)\b/.test(t)) return 'senior';
  if (/\b(0-2 years|1-2 years|entry level|fresh graduate)\b/.test(d)) return 'entry';
  if (/\b(5\+ years|6\+ years|7\+ years|8\+ years|senior)\b/.test(d)) return 'senior';
  return 'mid';
}

export function detectEmploymentType(rawType: string, title: string, description: string): EmploymentType {
  const text = `${rawType} ${title}`.toLowerCase();
  if (/\b(intern|internship)\b/.test(text)) return 'internship';
  if (/\b(contract|freelance|consultant|temporary|b2b)\b/.test(text)) return 'contract';
  if (/\b(part[- ]?time)\b/.test(text)) return 'part-time';
  if (/\b(internship)\b/.test(description.toLowerCase()) && !/\bfull[- ]?time\b/.test(text)) return 'internship';
  return 'full-time';
}

export function detectWorkMode(location: string, isRemoteHint: boolean, description: string): WorkMode {
  const text = `${location} ${description.slice(0, 400)}`.toLowerCase();
  if (/\bhybrid\b/.test(text)) return 'hybrid';
  if (isRemoteHint || /\b(remote|anywhere|worldwide|work from home|wfh)\b/.test(text)) return 'remote';
  return 'onsite';
}

export function parseSalaryRange(raw?: string): { min?: number; max?: number; currency: string } {
  if (!raw) return { currency: 'USD' };
  const currency = /€|eur/i.test(raw) ? 'EUR' : /£|gbp/i.test(raw) ? 'GBP' : /pkr|rs\.?/i.test(raw) ? 'PKR' : 'USD';
  const nums = Array.from(raw.matchAll(/(\d{2,3}(?:,\d{3})+|\d{2,3}\s?k)/gi)).map((m) => {
    const token = m[1].toLowerCase().replace(/,/g, '').trim();
    return token.endsWith('k') ? parseInt(token, 10) * 1000 : parseInt(token, 10);
  }).filter((n) => n >= 10000 && n <= 1000000);

  if (nums.length >= 2) {
    return { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]), currency };
  }
  if (nums.length === 1) {
    return { min: nums[0], max: nums[0], currency };
  }
  return { currency };
}

function parseCountryCity(location: string): { country: string; city: string } {
  const clean = (location || 'Remote').trim();
  if (/^(remote|worldwide|anywhere|global)$/i.test(clean)) {
    return { country: 'Worldwide', city: 'Remote' };
  }
  const parts = clean.split(/[,/|-]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { city: parts[0], country: parts[parts.length - 1] };
  }
  return { country: clean, city: '' };
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'CareerPilot-AI/1.0 (Mobeen Digital Solutions)',
        Accept: 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRemotive(query?: string): Promise<NormalizedJob[]> {
  const url = new URL('https://remotive.com/api/remote-jobs');
  url.searchParams.set('limit', '60');
  if (query && query.trim().length > 1) {
    url.searchParams.set('search', query.trim());
  }
  const res = await fetchWithTimeout(url.toString());
  if (!res.ok) throw new Error(`Remotive HTTP ${res.status}`);
  const data = (await res.json()) as {
    jobs?: Array<{
      id: number;
      url: string;
      title: string;
      company_name: string;
      company_logo?: string;
      category?: string;
      tags?: string[];
      job_type?: string;
      publication_date: string;
      candidate_required_location?: string;
      salary?: string;
      description: string;
    }>;
  };
  return (data.jobs ?? []).map((job) => {
    const cleanDesc = stripHtml(job.description || '');
    const location = job.candidate_required_location || 'Worldwide Remote';
    const { country, city } = parseCountryCity(location);
    const salary = parseSalaryRange(job.salary);
    const tags = [...(job.tags ?? []), ...(job.category ? [job.category] : [])];
    return {
      id: `remotive-${job.id}`,
      externalId: String(job.id),
      provider: 'remotive',
      providerLabel: 'Remotive',
      isLiveSource: true,
      title: job.title,
      company: job.company_name,
      companyLogo: job.company_logo || undefined,
      location,
      country,
      city,
      workMode: detectWorkMode(location, true, cleanDesc),
      employmentType: detectEmploymentType(job.job_type || '', job.title, cleanDesc),
      experienceLevel: detectExperienceLevel(job.title, cleanDesc),
      salaryMin: salary.min,
      salaryMax: salary.max,
      salaryCurrency: salary.currency,
      salaryText: job.salary || undefined,
      description: cleanDesc,
      descriptionSnippet: cleanDesc.slice(0, 260) + (cleanDesc.length > 260 ? '…' : ''),
      requiredSkills: extractSkillsFromText(`${job.title} ${cleanDesc}`, tags),
      tags: tags.slice(0, 6),
      applyUrl: job.url,
      recruiterEmail: extractRecruiterEmail(cleanDesc),
      postedAt: job.publication_date || new Date().toISOString(),
    };
  });
}

async function fetchArbeitnow(): Promise<NormalizedJob[]> {
  const res = await fetchWithTimeout('https://www.arbeitnow.com/api/job-board-api');
  if (!res.ok) throw new Error(`Arbeitnow HTTP ${res.status}`);
  const data = (await res.json()) as {
    data?: Array<{
      slug: string;
      company_name: string;
      title: string;
      description: string;
      remote: boolean;
      url: string;
      tags?: string[];
      job_types?: string[];
      location: string;
      created_at: number;
    }>;
  };
  return (data.data ?? []).slice(0, 70).map((job) => {
    const cleanDesc = stripHtml(job.description || '');
    const location = job.location || (job.remote ? 'Remote' : 'Europe');
    const { country, city } = parseCountryCity(location);
    const salary = parseSalaryRange(cleanDesc.slice(0, 600));
    const tags = job.tags ?? [];
    const postedDate = job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString();
    return {
      id: `arbeitnow-${job.slug}`,
      externalId: job.slug,
      provider: 'arbeitnow',
      providerLabel: 'Arbeitnow',
      isLiveSource: true,
      title: job.title,
      company: job.company_name,
      location,
      country: country || 'Germany',
      city,
      workMode: detectWorkMode(location, Boolean(job.remote), cleanDesc),
      employmentType: detectEmploymentType((job.job_types ?? []).join(' '), job.title, cleanDesc),
      experienceLevel: detectExperienceLevel(job.title, cleanDesc),
      salaryMin: salary.min,
      salaryMax: salary.max,
      salaryCurrency: salary.currency,
      description: cleanDesc,
      descriptionSnippet: cleanDesc.slice(0, 260) + (cleanDesc.length > 260 ? '…' : ''),
      requiredSkills: extractSkillsFromText(`${job.title} ${cleanDesc}`, tags),
      tags: tags.slice(0, 6),
      applyUrl: job.url,
      recruiterEmail: extractRecruiterEmail(cleanDesc),
      postedAt: postedDate,
    };
  });
}

async function fetchJobicy(query?: string): Promise<NormalizedJob[]> {
  const url = new URL('https://jobicy.com/api/v2/remote-jobs');
  url.searchParams.set('count', '40');
  if (query && query.trim().length > 1) {
    url.searchParams.set('tag', query.trim().split(/\s+/)[0]);
  }
  const res = await fetchWithTimeout(url.toString());
  if (!res.ok) throw new Error(`Jobicy HTTP ${res.status}`);
  const data = (await res.json()) as {
    jobs?: Array<{
      id: number;
      url: string;
      jobTitle: string;
      companyName: string;
      companyLogo?: string;
      jobIndustry?: string[];
      jobType?: string[];
      jobGeo?: string;
      jobLevel?: string;
      jobExcerpt?: string;
      jobDescription?: string;
      pubDate?: string;
      annualSalaryMin?: string | number;
      annualSalaryMax?: string | number;
      salaryCurrency?: string;
    }>;
  };
  return (data.jobs ?? []).map((job) => {
    const cleanDesc = stripHtml(job.jobDescription || job.jobExcerpt || '');
    const location = job.jobGeo || 'Remote';
    const { country, city } = parseCountryCity(location);
    const sMin = job.annualSalaryMin ? Number(job.annualSalaryMin) : undefined;
    const sMax = job.annualSalaryMax ? Number(job.annualSalaryMax) : undefined;
    const currency = job.salaryCurrency || 'USD';
    const tags = [...(job.jobIndustry ?? []), ...(job.jobType ?? [])];
    return {
      id: `jobicy-${job.id}`,
      externalId: String(job.id),
      provider: 'jobicy',
      providerLabel: 'Jobicy',
      isLiveSource: true,
      title: job.jobTitle,
      company: job.companyName,
      companyLogo: job.companyLogo || undefined,
      location,
      country,
      city,
      workMode: detectWorkMode(location, true, cleanDesc),
      employmentType: detectEmploymentType((job.jobType ?? []).join(' '), job.jobTitle, cleanDesc),
      experienceLevel: detectExperienceLevel(`${job.jobLevel || ''} ${job.jobTitle}`, cleanDesc),
      salaryMin: sMin && !Number.isNaN(sMin) ? sMin : undefined,
      salaryMax: sMax && !Number.isNaN(sMax) ? sMax : undefined,
      salaryCurrency: currency,
      salaryText: sMin && sMax ? `${currency} ${sMin.toLocaleString()} - ${sMax.toLocaleString()}` : undefined,
      description: cleanDesc,
      descriptionSnippet: (stripHtml(job.jobExcerpt || '') || cleanDesc).slice(0, 260),
      requiredSkills: extractSkillsFromText(`${job.jobTitle} ${cleanDesc}`, tags),
      tags: tags.slice(0, 6),
      applyUrl: job.url,
      recruiterEmail: extractRecruiterEmail(cleanDesc),
      postedAt: job.pubDate ? new Date(job.pubDate).toISOString() : new Date().toISOString(),
    };
  });
}

async function fetchAdzuna(filters: JobSearchFilters): Promise<NormalizedJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return [];
  const countryCode = (filters.country || 'us').toLowerCase().slice(0, 2);
  const supported = ['us', 'gb', 'de', 'fr', 'ca', 'au', 'in', 'nl', 'sg'];
  const code = supported.includes(countryCode) ? countryCode : 'us';
  const url = new URL(`https://api.adzuna.com/v1/api/jobs/${code}/search/1`);
  url.searchParams.set('app_id', appId);
  url.searchParams.set('app_key', appKey);
  url.searchParams.set('results_per_page', '30');
  if (filters.query || filters.title) {
    url.searchParams.set('what', [filters.title, filters.query].filter(Boolean).join(' '));
  }
  if (filters.city) {
    url.searchParams.set('where', filters.city);
  }
  const res = await fetchWithTimeout(url.toString());
  if (!res.ok) throw new Error(`Adzuna HTTP ${res.status}`);
  const data = (await res.json()) as {
    results?: Array<{
      id: string;
      title: string;
      description: string;
      redirect_url: string;
      created: string;
      salary_min?: number;
      salary_max?: number;
      contract_time?: string;
      company?: { display_name?: string };
      location?: { display_name?: string; area?: string[] };
    }>;
  };
  return (data.results ?? []).map((job) => {
    const cleanDesc = stripHtml(job.description || '');
    const location = job.location?.display_name || code.toUpperCase();
    const { country, city } = parseCountryCity(location);
    return {
      id: `adzuna-${job.id}`,
      externalId: String(job.id),
      provider: 'adzuna',
      providerLabel: 'Adzuna',
      isLiveSource: true,
      title: job.title,
      company: job.company?.display_name || 'Hiring Company',
      location,
      country: job.location?.area?.[0] || country,
      city: city || job.location?.area?.[job.location.area.length - 1] || '',
      workMode: detectWorkMode(location, false, cleanDesc),
      employmentType: detectEmploymentType(job.contract_time || '', job.title, cleanDesc),
      experienceLevel: detectExperienceLevel(job.title, cleanDesc),
      salaryMin: job.salary_min ? Math.round(job.salary_min) : undefined,
      salaryMax: job.salary_max ? Math.round(job.salary_max) : undefined,
      salaryCurrency: code === 'gb' ? 'GBP' : code === 'de' || code === 'fr' || code === 'nl' ? 'EUR' : 'USD',
      description: cleanDesc,
      descriptionSnippet: cleanDesc.slice(0, 260) + (cleanDesc.length > 260 ? '…' : ''),
      requiredSkills: extractSkillsFromText(`${job.title} ${cleanDesc}`),
      tags: [],
      applyUrl: job.redirect_url,
      recruiterEmail: extractRecruiterEmail(cleanDesc),
      postedAt: job.created || new Date().toISOString(),
    };
  });
}

async function fetchJSearch(filters: JobSearchFilters): Promise<NormalizedJob[]> {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) return [];
  const q = [filters.title, filters.query, filters.city, filters.country].filter(Boolean).join(' ') || 'software engineer';
  const url = new URL('https://jsearch.p.rapidapi.com/search');
  url.searchParams.set('query', q);
  url.searchParams.set('page', '1');
  url.searchParams.set('num_pages', '1');
  const res = await fetchWithTimeout(url.toString(), {
    headers: {
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
    },
  });
  if (!res.ok) throw new Error(`JSearch HTTP ${res.status}`);
  const data = (await res.json()) as {
    data?: Array<{
      job_id: string;
      job_title: string;
      employer_name: string;
      employer_logo?: string;
      employer_website?: string;
      job_city?: string;
      job_country?: string;
      job_is_remote?: boolean;
      job_employment_type?: string;
      job_description?: string;
      job_apply_link?: string;
      job_posted_at_datetime_utc?: string;
      job_min_salary?: number;
      job_max_salary?: number;
      job_salary_currency?: string;
    }>;
  };
  return (data.data ?? []).map((job) => {
    const cleanDesc = stripHtml(job.job_description || '');
    const location = [job.job_city, job.job_country].filter(Boolean).join(', ') || (job.job_is_remote ? 'Remote' : 'Unspecified');
    return {
      id: `jsearch-${job.job_id}`,
      externalId: job.job_id,
      provider: 'jsearch',
      providerLabel: 'JSearch',
      isLiveSource: true,
      title: job.job_title,
      company: job.employer_name,
      companyLogo: job.employer_logo || undefined,
      companyUrl: job.employer_website || undefined,
      location,
      country: job.job_country || '',
      city: job.job_city || '',
      workMode: detectWorkMode(location, Boolean(job.job_is_remote), cleanDesc),
      employmentType: detectEmploymentType(job.job_employment_type || '', job.job_title, cleanDesc),
      experienceLevel: detectExperienceLevel(job.job_title, cleanDesc),
      salaryMin: job.job_min_salary || undefined,
      salaryMax: job.job_max_salary || undefined,
      salaryCurrency: job.job_salary_currency || 'USD',
      description: cleanDesc,
      descriptionSnippet: cleanDesc.slice(0, 260) + (cleanDesc.length > 260 ? '…' : ''),
      requiredSkills: extractSkillsFromText(`${job.job_title} ${cleanDesc}`),
      tags: [],
      applyUrl: job.job_apply_link || '',
      recruiterEmail: extractRecruiterEmail(cleanDesc),
      postedAt: job.job_posted_at_datetime_utc || new Date().toISOString(),
    };
  });
}

// Simple 5-minute memory cache per search key to stay polite to upstream APIs
const providerCache = new Map<string, { expiresAt: number; jobs: NormalizedJob[]; providers: JobProviderStatus[] }>();

export async function searchAllJobProviders(filters: JobSearchFilters): Promise<{
  jobs: NormalizedJob[];
  total: number;
  providers: JobProviderStatus[];
  fetchedAt: string;
}> {
  const cacheKey = `${(filters.query || '').toLowerCase().trim()}|${(filters.title || '').toLowerCase().trim()}|${filters.provider || 'all'}`;
  const now = Date.now();
  let baseJobs: NormalizedJob[];
  let providers: JobProviderStatus[];

  const cached = providerCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    baseJobs = cached.jobs;
    providers = cached.providers;
  } else {
    const queryTerm = [filters.title, filters.query].filter(Boolean).join(' ').trim() || undefined;
    const target = filters.provider && filters.provider !== 'all' ? filters.provider : 'all';

    const tasks: Array<Promise<{ status: JobProviderStatus; jobs: NormalizedJob[] }>> = [];

    if (target === 'all' || target === 'remotive') {
      tasks.push(
        fetchRemotive(queryTerm)
          .then((jobs) => ({ status: { id: 'remotive', label: 'Remotive', status: 'live' as const, count: jobs.length }, jobs }))
          .catch((err) => ({ status: { id: 'remotive', label: 'Remotive', status: 'error' as const, count: 0, note: String(err?.message || err) }, jobs: [] }))
      );
    }

    if (target === 'all' || target === 'arbeitnow') {
      tasks.push(
        fetchArbeitnow()
          .then((jobs) => ({ status: { id: 'arbeitnow', label: 'Arbeitnow', status: 'live' as const, count: jobs.length }, jobs }))
          .catch((err) => ({ status: { id: 'arbeitnow', label: 'Arbeitnow', status: 'error' as const, count: 0, note: String(err?.message || err) }, jobs: [] }))
      );
    }

    if (target === 'all' || target === 'jobicy') {
      tasks.push(
        fetchJobicy(queryTerm)
          .then((jobs) => ({ status: { id: 'jobicy', label: 'Jobicy', status: 'live' as const, count: jobs.length }, jobs }))
          .catch((err) => ({ status: { id: 'jobicy', label: 'Jobicy', status: 'error' as const, count: 0, note: String(err?.message || err) }, jobs: [] }))
      );
    }

    if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY && (target === 'all' || target === 'adzuna')) {
      tasks.push(
        fetchAdzuna(filters)
          .then((jobs) => ({ status: { id: 'adzuna', label: 'Adzuna', status: 'live' as const, count: jobs.length }, jobs }))
          .catch((err) => ({ status: { id: 'adzuna', label: 'Adzuna', status: 'error' as const, count: 0, note: String(err?.message || err) }, jobs: [] }))
      );
    } else if (target === 'all' || target === 'adzuna') {
      tasks.push(Promise.resolve({
        status: { id: 'adzuna', label: 'Adzuna', status: 'unconfigured' as const, count: 0, note: 'Set ADZUNA_APP_ID & ADZUNA_APP_KEY on server to enable.' },
        jobs: [],
      }));
    }

    if (process.env.RAPIDAPI_KEY && (target === 'all' || target === 'jsearch')) {
      tasks.push(
        fetchJSearch(filters)
          .then((jobs) => ({ status: { id: 'jsearch', label: 'JSearch (RapidAPI)', status: 'live' as const, count: jobs.length }, jobs }))
          .catch((err) => ({ status: { id: 'jsearch', label: 'JSearch (RapidAPI)', status: 'error' as const, count: 0, note: String(err?.message || err) }, jobs: [] }))
      );
    } else if (target === 'all' || target === 'jsearch') {
      tasks.push(Promise.resolve({
        status: { id: 'jsearch', label: 'JSearch (RapidAPI)', status: 'unconfigured' as const, count: 0, note: 'Set RAPIDAPI_KEY on server to enable.' },
        jobs: [],
      }));
    }

    const results = await Promise.all(tasks);
    providers = results.map((r) => r.status);
    const seen = new Set<string>();
    baseJobs = [];
    for (const r of results) {
      for (const job of r.jobs) {
        const key = `${job.title.toLowerCase().trim()}::${job.company.toLowerCase().trim()}`;
        if (!seen.has(key) && job.applyUrl) {
          seen.add(key);
          baseJobs.push(job);
        }
      }
    }
    providerCache.set(cacheKey, { expiresAt: now + 5 * 60 * 1000, jobs: baseJobs, providers });
  }

  // Apply granular filters
  const qLower = (filters.query || '').toLowerCase().trim();
  const titleLower = (filters.title || '').toLowerCase().trim();
  const countryLower = (filters.country || '').toLowerCase().trim();
  const cityLower = (filters.city || '').toLowerCase().trim();
  const companyLower = (filters.company || '').toLowerCase().trim();
  const cutoffMs =
    filters.datePosted === '24h' ? 24 * 3600 * 1000
      : filters.datePosted === '7d' ? 7 * 24 * 3600 * 1000
      : filters.datePosted === '30d' ? 30 * 24 * 3600 * 1000
      : 0;

  const filtered = baseJobs.filter((job) => {
    if (titleLower && !job.title.toLowerCase().includes(titleLower)) return false;
    if (qLower) {
      const hay = `${job.title} ${job.company} ${job.description} ${job.requiredSkills.join(' ')} ${job.tags.join(' ')}`.toLowerCase();
      const terms = qLower.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    if (countryLower && countryLower !== 'all') {
      const locHay = `${job.country} ${job.location}`.toLowerCase();
      if (!locHay.includes(countryLower) && !locHay.includes('worldwide') && !locHay.includes('anywhere')) return false;
    }
    if (cityLower) {
      const locHay = `${job.city} ${job.location}`.toLowerCase();
      if (!locHay.includes(cityLower)) return false;
    }
    if (companyLower && !job.company.toLowerCase().includes(companyLower)) return false;
    if (filters.workMode && filters.workMode !== 'all' && job.workMode !== filters.workMode) return false;
    if (filters.employmentType && filters.employmentType !== 'all' && job.employmentType !== filters.employmentType) return false;
    if (filters.experienceLevel && filters.experienceLevel !== 'all' && job.experienceLevel !== filters.experienceLevel) return false;
    if (filters.salaryMin && filters.salaryMin > 0) {
      const upper = job.salaryMax ?? job.salaryMin;
      if (!upper || upper < filters.salaryMin) return false;
    }
    if (cutoffMs > 0) {
      const postedMs = Date.parse(job.postedAt);
      if (!Number.isNaN(postedMs) && now - postedMs > cutoffMs) return false;
    }
    return true;
  });

  // Sort
  if (filters.sort === 'date') {
    filtered.sort((a, b) => Date.parse(b.postedAt) - Date.parse(a.postedAt));
  } else if (qLower || titleLower) {
    const scoreTerm = (job: NormalizedJob) => {
      let s = 0;
      const t = job.title.toLowerCase();
      if (titleLower && t.includes(titleLower)) s += 10;
      if (qLower && t.includes(qLower)) s += 8;
      if (qLower && job.requiredSkills.some((sk) => sk.toLowerCase().includes(qLower))) s += 5;
      return s;
    };
    filtered.sort((a, b) => scoreTerm(b) - scoreTerm(a) || Date.parse(b.postedAt) - Date.parse(a.postedAt));
  } else {
    filtered.sort((a, b) => Date.parse(b.postedAt) - Date.parse(a.postedAt));
  }

  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 100);
  return {
    jobs: filtered.slice(0, limit),
    total: filtered.length,
    providers,
    fetchedAt: new Date().toISOString(),
  };
}
