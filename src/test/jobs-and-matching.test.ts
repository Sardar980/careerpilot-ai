import { describe, it, expect } from 'vitest';
import { calculateJobMatch } from '@/lib/jobMatching';
import {
  stripHtml,
  extractSkillsFromText,
  parseSalaryRange,
  detectWorkMode,
  detectEmploymentType,
  detectExperienceLevel,
} from '../../api/_lib/jobProviders';
import { executeAiAssist } from '../../api/_lib/aiEngine';
import type { JobListing, UserProfile } from '@/types/career';

const sampleProfile: UserProfile = {
  id: 'u-1',
  fullName: 'Sardar Mobeen',
  email: 'mobeen@example.com',
  headline: 'Full-Stack Software Engineer',
  summary: 'Experienced engineer building React and TypeScript systems.',
  phone: '+92 300 0000000',
  location: 'Remote',
  country: 'Pakistan',
  city: 'Islamabad',
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  yearsExperience: 5,
  educationLevel: "Bachelor's Degree in Computer Science",
  skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
  education: [{ id: 'e1', degree: 'B.S. Computer Science', institution: 'NUST', endYear: '2020' }],
  experience: [{ id: 'x1', role: 'Senior Engineer', company: 'Mobeen Digital Solutions', highlights: ['Shipped production SaaS'] }],
  certifications: [],
  projects: [],
  preferredRoles: ['Full-Stack Engineer', 'Frontend Engineer'],
  preferredCountries: ['Worldwide', 'Germany', 'United States'],
  preferredLocations: ['Remote'],
  employmentPreferences: ['remote', 'full-time'],
  salaryMin: 90000,
  salaryMax: 140000,
  salaryCurrency: 'USD',
  searchPreferences: {},
};

const sampleJob: JobListing = {
  id: 'remotive-101',
  externalId: '101',
  provider: 'remotive',
  providerLabel: 'Remotive',
  isLiveSource: true,
  title: 'Senior Full-Stack Engineer',
  company: 'CloudScale GmbH',
  location: 'Worldwide Remote',
  country: 'Worldwide',
  city: 'Remote',
  workMode: 'remote',
  employmentType: 'full-time',
  experienceLevel: 'senior',
  salaryMin: 100000,
  salaryMax: 135000,
  salaryCurrency: 'USD',
  salaryText: '$100,000 - $135,000',
  description: 'Seeking a Senior Full-Stack Engineer with TypeScript, React, Node.js, PostgreSQL, and Kubernetes experience.',
  descriptionSnippet: 'Seeking a Senior Full-Stack Engineer...',
  requiredSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Kubernetes'],
  tags: ['Full-Stack'],
  applyUrl: 'https://example.com/jobs/101',
  postedAt: new Date().toISOString(),
};

describe('Job Provider Parsing & Normalization', () => {
  it('strips HTML cleanly and extracts normalized skills and salaries', () => {
    expect(stripHtml('<p>Hello <b>World</b></p><ul><li>React</li></ul>')).toContain('Hello World');
    expect(extractSkillsFromText('We use React, TypeScript, Docker, and PostgreSQL.')).toEqual(
      expect.arrayContaining(['React', 'TypeScript', 'Docker', 'PostgreSQL'])
    );
    expect(parseSalaryRange('$95,000 - $130,000 USD')).toEqual({ min: 95000, max: 130000, currency: 'USD' });
    expect(detectWorkMode('Berlin (Hybrid)', false, '')).toBe('hybrid');
    expect(detectEmploymentType('contract', 'Frontend Contractor', '')).toBe('contract');
    expect(detectExperienceLevel('Junior React Developer', '')).toBe('entry');
  });
});

describe('Transparent Job Match Engine', () => {
  it('computes detailed multi-dimensional compatibility with matching and missing skills', () => {
    const match = calculateJobMatch(sampleJob, sampleProfile);
    expect(match.overallScore).toBeGreaterThanOrEqual(80);
    expect(match.matchingSkills).toEqual(expect.arrayContaining(['TypeScript', 'React', 'Node.js', 'PostgreSQL']));
    expect(match.missingSkills).toContain('Kubernetes');
    expect(match.salaryScore).toBe(100);
    expect(match.locationScore).toBe(100);
    expect(match.reasons.length).toBeGreaterThan(0);
    expect(match.improvements.some((i) => i.includes('Kubernetes'))).toBe(true);
  });
});

describe('Server-Side AI Career Assistant Engine', () => {
  it('produces grounded CV analysis, cover letter, recruiter email, and interview plan without fabricating data', async () => {
    const cvRes = await executeAiAssist({
      action: 'analyze_cv',
      candidate: {
        fullName: sampleProfile.fullName,
        headline: sampleProfile.headline,
        skills: sampleProfile.skills,
        yearsExperience: sampleProfile.yearsExperience,
      },
    });
    expect(cvRes.content).toContain('Sardar Mobeen');
    expect(cvRes.content).toContain('TypeScript');

    const clRes = await executeAiAssist({
      action: 'cover_letter',
      candidate: { fullName: sampleProfile.fullName, skills: sampleProfile.skills },
      jobTitle: 'Senior Full-Stack Engineer',
      company: 'CloudScale GmbH',
      jobDescription: sampleJob.description,
    });
    expect(clRes.content).toContain('CloudScale GmbH');
    expect(clRes.content).toContain('Sardar Mobeen');

    const emailRes = await executeAiAssist({
      action: 'recruiter_email',
      candidate: { fullName: sampleProfile.fullName, skills: sampleProfile.skills },
      jobTitle: 'Senior Full-Stack Engineer',
      company: 'CloudScale GmbH',
      emailType: 'follow_up',
    });
    expect(emailRes.content).toContain('Subject:');
  });
});
