import { describe, it, expect } from 'vitest';
import { validateResumeFile, parseResumeText, MAX_RESUME_FILE_SIZE } from '@/lib/resumeParser';

describe('Resume Upload Validation', () => {
  it('accepts valid PDF and DOCX resume files', () => {
    const pdf = new File(['%PDF-1.4 sample content'], 'sardar-cv.pdf', { type: 'application/pdf' });
    const docx = new File(['PK sample docx'], 'sardar-cv.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    expect(validateResumeFile(pdf)).toEqual({ valid: true, fileType: 'pdf' });
    expect(validateResumeFile(docx)).toEqual({ valid: true, fileType: 'docx' });
  });

  it('rejects unsupported file extensions and MIME types', () => {
    const exe = new File(['binary'], 'malware.exe', { type: 'application/octet-stream' });
    const res = validateResumeFile(exe);
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/unsupported format/i);
  });

  it('rejects empty files and files exceeding 10MB', () => {
    const empty = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(validateResumeFile(empty).valid).toBe(false);

    const big = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(big, 'size', { value: MAX_RESUME_FILE_SIZE + 1024 });
    expect(validateResumeFile(big).valid).toBe(false);
    expect(validateResumeFile(big).error).toMatch(/10 mb/i);
  });
});

describe('Resume Parsing & ATS Scoring', () => {
  const sampleResume = `
Sardar Mobeen
Islamabad, Pakistan
sardar.mobeen@example.com | +92 300 1234567 | https://linkedin.com/in/sardarmobeen | https://github.com/Sardar980

PROFESSIONAL SUMMARY
Full-Stack Software Engineer with 5+ years of experience architecting scalable React, TypeScript, Node.js, and PostgreSQL web platforms. Reduced API latency by 45% across 25,000 active users.

SKILLS
TypeScript, React, Next.js, Node.js, PostgreSQL, SQL, Docker, AWS, Tailwind CSS, Git, CI/CD, Testing, REST API

EXPERIENCE
Senior Software Engineer | Mobeen Digital Solutions | Jan 2022 - Present
- Architected multi-tenant SaaS applications serving 25,000 users with 99.9% uptime.
- Automated CI/CD deployment pipelines reducing release time by 60%.

Software Engineer | CloudWave Systems | 2020 - 2021
- Developed React dashboards and PostgreSQL reporting APIs.

EDUCATION
Bachelor of Science in Computer Science - NUST Islamabad (2020)

CERTIFICATIONS
AWS Certified Solutions Architect - Associate

PROJECTS
CareerPilot AI - Built full-stack career intelligence suite with TypeScript and Supabase.
  `.trim();

  it('extracts contact details, skills, education, experience, and certifications accurately', () => {
    const result = parseResumeText(sampleResume);

    expect(result.parsedData.contact.name).toBe('Sardar Mobeen');
    expect(result.parsedData.contact.email).toBe('sardar.mobeen@example.com');
    expect(result.parsedData.contact.github).toContain('github.com/Sardar980');
    expect(result.parsedData.skills).toEqual(
      expect.arrayContaining(['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'])
    );
    expect(result.parsedData.education.length).toBeGreaterThanOrEqual(1);
    expect(result.parsedData.experience.length).toBeGreaterThanOrEqual(1);
    expect(result.parsedData.certifications.length).toBeGreaterThanOrEqual(1);
    expect(result.parsedData.estimatedYearsExperience).toBe(5);
    expect(result.parsedData.suggestedTitles).toContain('Full-Stack Software Engineer');
  });

  it('awards strong ATS and Quality scores to complete quantified resumes and flags weak ones', () => {
    const strong = parseResumeText(sampleResume);
    expect(strong.qualityScore).toBeGreaterThanOrEqual(75);
    expect(strong.atsScore).toBeGreaterThanOrEqual(80);

    const weak = parseResumeText('Looking for any job. Hard worker.');
    expect(weak.qualityScore).toBeLessThan(55);
    expect(weak.recommendations.length).toBeGreaterThanOrEqual(3);
  });
});
