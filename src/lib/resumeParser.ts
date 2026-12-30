import { jsPDF } from 'jspdf';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ParsedResumeData,
  ProjectItem,
  ResumeRecommendation,
  UserProfile,
} from '@/types/career';

export const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const SKILL_DICTIONARY = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'HTML', 'CSS', 'Tailwind CSS',
  'Node.js', 'Express', 'NestJS', 'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'Kotlin',
  'Swift', 'Go', 'Rust', 'C#', '.NET', 'C++', 'PHP', 'Laravel', 'Ruby', 'Ruby on Rails', 'GraphQL', 'REST API',
  'SQL', 'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Elasticsearch', 'Supabase', 'Firebase',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'Linux',
  'Git', 'Nginx', 'Microservices', 'System Design', 'Distributed Systems', 'OAuth', 'JWT',
  'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'NLP', 'LLM', 'LangChain',
  'Data Science', 'Data Analysis', 'Pandas', 'NumPy', 'Spark', 'SQL Analytics', 'Tableau', 'Power BI', 'Excel',
  'Android', 'iOS', 'React Native', 'Flutter', 'Capacitor', 'PWA',
  'Figma', 'UI/UX', 'Design Systems', 'Accessibility', 'Wireframing',
  'Testing', 'Vitest', 'Jest', 'Playwright', 'Cypress', 'Selenium', 'QA Automation',
  'Cybersecurity', 'Penetration Testing', 'DevOps', 'SRE', 'Observability',
  'Product Management', 'Agile', 'Scrum', 'Jira', 'Project Management', 'Stakeholder Management',
  'Leadership', 'Communication', 'Technical Writing', 'SEO', 'Digital Marketing', 'Salesforce', 'HubSpot',
];

const HIGH_DEMAND_COMPLEMENTARY_SKILLS = [
  'TypeScript', 'SQL', 'Docker', 'AWS', 'CI/CD', 'Testing', 'Git', 'System Design', 'REST API', 'Agile',
];

export function validateResumeFile(file: File): { valid: boolean; error?: string; fileType?: 'pdf' | 'docx' } {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isPdf = ext === 'pdf' || file.type === 'application/pdf';
  const isDocx =
    ext === 'docx' ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (!isPdf && !isDocx) {
    return { valid: false, error: 'Unsupported format. Please upload a PDF (.pdf) or Word (.docx) resume.' };
  }
  if (file.size === 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }
  if (file.size > MAX_RESUME_FILE_SIZE) {
    return { valid: false, error: 'File exceeds the 10 MB security limit.' };
  }
  return { valid: true, fileType: isPdf ? 'pdf' : 'docx' };
}

export async function extractTextFromFile(file: File, fileType: 'pdf' | 'docx'): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();

  if (fileType === 'docx') {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ arrayBuffer });
    return (result.value || '').trim();
  }

  // PDF extraction using pdfjs-dist with bundled worker
  const pdfjs = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let i = 1; i <= Math.min(pdf.numPages, 15); i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push(strings.join(' '));
  }

  return pages.join('\n\n').replace(/[ \t]+/g, ' ').trim();
}

function uid(prefix: string, idx: number): string {
  return `${prefix}-${idx + 1}`;
}

export function parseResumeText(rawText: string): {
  parsedData: ParsedResumeData;
  qualityScore: number;
  atsScore: number;
  missingSkills: string[];
  recommendations: ResumeRecommendation[];
} {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);
  const words = normalized.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Contact extraction
  const emailMatch = normalized.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  const phoneMatch = normalized.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/);
  const linkedinMatch = normalized.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const githubMatch = normalized.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);
  const portfolioMatch = normalized.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s]*)?/i);

  const likelyName =
    lines.find(
      (line) =>
        line.length >= 4 &&
        line.length <= 48 &&
        !line.includes('@') &&
        !/\d{4}/.test(line) &&
        !/^(resume|curriculum vitae|cv|summary|experience|education|skills)$/i.test(line) &&
        /^[A-Za-z .'-]+$/.test(line)
    ) || undefined;

  const locationLine = lines.find((line) =>
    /\b(pakistan|usa|united states|uk|united kingdom|canada|germany|uae|dubai|london|new york|remote|lahore|karachi|islamabad|berlin|toronto|san francisco)\b/i.test(line) &&
    line.length < 80
  );

  // Skills extraction
  const foundSkills = new Set<string>();
  const lowerAll = normalized.toLowerCase();
  for (const skill of SKILL_DICTIONARY) {
    const esc = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-z0-9+#.])${esc}([^a-z0-9+#]|$)`, 'i').test(lowerAll)) {
      foundSkills.add(skill);
    }
  }
  const skills = Array.from(foundSkills);

  // Sections detection
  const sectionPatterns: Array<{ name: string; regex: RegExp }> = [
    { name: 'Summary', regex: /\b(summary|profile|objective|about me)\b/i },
    { name: 'Skills', regex: /\b(skills|technologies|technical stack|competencies)\b/i },
    { name: 'Experience', regex: /\b(experience|employment|work history|career history)\b/i },
    { name: 'Education', regex: /\b(education|academic|university|qualifications)\b/i },
    { name: 'Projects', regex: /\b(projects|portfolio|key initiatives)\b/i },
    { name: 'Certifications', regex: /\b(certifications|certificates|licenses|awards)\b/i },
  ];
  const sectionsDetected = sectionPatterns.filter((s) => s.regex.test(normalized)).map((s) => s.name);

  // Education extraction
  const education: EducationItem[] = [];
  const degreeRegex = /\b(ph\.?d|doctorate|master(?:'s)?|m\.?sc|m\.?s\.?|mba|bachelor(?:'s)?|b\.?sc|b\.?s\.?|b\.?e\.?|b\.?tech|associate|diploma)\b[^\n]{0,90}/gi;
  const eduMatches = Array.from(normalized.matchAll(degreeRegex));
  eduMatches.slice(0, 4).forEach((m, idx) => {
    const snippet = m[0].trim();
    const yearMatch = snippet.match(/\b(19|20)\d{2}\b/);
    const parts = snippet.split(/[-–|,]/).map((s) => s.trim()).filter(Boolean);
    education.push({
      id: uid('edu', idx),
      degree: parts[0] || snippet,
      institution: parts[1] || 'University / Institution',
      endYear: yearMatch?.[0],
    });
  });

  // Experience extraction
  const experience: ExperienceItem[] = [];
  const roleLineRegex = /\b(engineer|developer|architect|designer|manager|analyst|scientist|consultant|specialist|director|lead|intern|coordinator|administrator|officer)\b/i;
  const dateRangeRegex = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–to]+\s*(Present|Current|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\b/i;

  for (let i = 0; i < lines.length && experience.length < 6; i++) {
    const line = lines[i];
    if (line.length <= 120 && roleLineRegex.test(line) && !/^(summary|skills|education)/i.test(line)) {
      const nextLine = lines[i + 1] || '';
      const range = line.match(dateRangeRegex) || nextLine.match(dateRangeRegex);
      const splitParts = line.replace(dateRangeRegex, '').split(/\s+at\s+|\s*[|–-]\s*/i).map((s) => s.trim()).filter(Boolean);
      const role = splitParts[0];
      const company = splitParts[1] || (nextLine && nextLine.length < 70 && !roleLineRegex.test(nextLine) ? nextLine.replace(dateRangeRegex, '').trim() : '');
      if (role && role.length >= 4 && role.length <= 75) {
        experience.push({
          id: uid('exp', experience.length),
          role,
          company: company || 'Organization',
          startDate: range?.[1],
          endDate: range?.[2],
          current: range ? /present|current/i.test(range[2]) : false,
          highlights: [],
        });
      }
    }
  }

  // Certifications extraction
  const certifications: CertificationItem[] = [];
  const certRegex = /\b(AWS Certified|Google Cloud|Azure|PMP|Scrum Master|CISSP|CKA|CompTIA|Meta|Coursera|IBM|Oracle|Cisco|Microsoft Certified)[^\n]{0,70}/gi;
  Array.from(normalized.matchAll(certRegex)).slice(0, 5).forEach((m, idx) => {
    certifications.push({
      id: uid('cert', idx),
      name: m[0].trim(),
      issuer: m[1],
    });
  });

  // Projects extraction (lightweight heuristic)
  const projects: ProjectItem[] = [];
  const projIdx = lines.findIndex((l) => /^projects\b/i.test(l));
  if (projIdx >= 0) {
    for (let i = projIdx + 1; i < Math.min(lines.length, projIdx + 7); i++) {
      const l = lines[i];
      if (/^(education|certifications|skills|experience|references)\b/i.test(l)) break;
      if (l.length >= 12 && l.length <= 160) {
        projects.push({
          id: uid('proj', projects.length),
          name: l.split(/[-–:]/)[0].trim().slice(0, 60),
          description: l,
          technologies: skills.filter((sk) => l.toLowerCase().includes(sk.toLowerCase())).slice(0, 5),
        });
      }
    }
  }

  // Years of experience estimation
  let estimatedYearsExperience = 0;
  const explicitYears = normalized.match(/\b(\d{1,2})\+?\s+years?\s+(?:of\s+)?experience\b/i);
  if (explicitYears) {
    estimatedYearsExperience = Math.min(40, parseInt(explicitYears[1], 10));
  } else {
    const yearsFound = Array.from(normalized.matchAll(/\b(199\d|20[0-2]\d)\b/g))
      .map((m) => parseInt(m[0], 10))
      .filter((y) => y >= 1995 && y <= new Date().getFullYear());
    if (yearsFound.length >= 2) {
      const span = Math.max(...yearsFound) - Math.min(...yearsFound);
      estimatedYearsExperience = Math.min(25, Math.max(1, span));
    } else if (experience.length > 0) {
      estimatedYearsExperience = Math.min(12, experience.length * 2);
    }
  }

  // Summary excerpt
  const summaryIdx = lines.findIndex((l) => /^(summary|professional summary|profile|about)\b/i.test(l));
  const summary =
    summaryIdx >= 0 && lines[summaryIdx + 1]
      ? lines.slice(summaryIdx + 1, summaryIdx + 4).join(' ').slice(0, 480)
      : lines.slice(1, 4).join(' ').slice(0, 320);

  // Suggested titles
  const lowerSkills = new Set(skills.map((s) => s.toLowerCase()));
  const suggestedTitles: string[] = [];
  if (['react', 'typescript', 'javascript', 'next.js', 'vue', 'angular'].some((s) => lowerSkills.has(s))) {
    suggestedTitles.push('Frontend Software Engineer');
  }
  if (['node.js', 'python', 'java', 'go', 'postgresql', 'sql', 'django', 'fastapi'].some((s) => lowerSkills.has(s))) {
    suggestedTitles.push('Backend Software Engineer');
  }
  if (suggestedTitles.length === 2) {
    suggestedTitles.unshift('Full-Stack Software Engineer');
  }
  if (['machine learning', 'data science', 'pytorch', 'tensorflow', 'pandas'].some((s) => lowerSkills.has(s))) {
    suggestedTitles.push('Data Scientist / ML Engineer');
  }
  if (['docker', 'kubernetes', 'aws', 'azure', 'gcp', 'terraform'].some((s) => lowerSkills.has(s))) {
    suggestedTitles.push('Cloud / DevOps Engineer');
  }
  if (['android', 'ios', 'react native', 'flutter'].some((s) => lowerSkills.has(s))) {
    suggestedTitles.push('Mobile Application Developer');
  }
  if (suggestedTitles.length === 0) {
    suggestedTitles.push('Software & Digital Specialist', 'Operations & Technical Analyst');
  }

  // Scoring & Recommendations
  const recommendations: ResumeRecommendation[] = [];
  let qualityScore = 30;
  let atsScore = 35;

  const hasMetrics = /\b\d+%|\$\d+|\b\d+\s?(?:x|users|clients|customers|projects|ms|seconds|hours|million|k\b)/i.test(normalized);
  const hasActionVerbs = /\b(built|architected|led|delivered|optimized|reduced|increased|designed|implemented|launched|automated|managed|improved|developed)\b/i.test(normalized);

  if (emailMatch) {
    qualityScore += 8;
    atsScore += 10;
  } else {
    recommendations.push({
      id: 'rec-email',
      category: 'contact',
      severity: 'high',
      title: 'Missing contact email address',
      detail: 'Add a professional email address in the header so recruiters and ATS parsers can index your contact info.',
    });
  }

  if (phoneMatch) {
    qualityScore += 5;
    atsScore += 5;
  }

  if (linkedinMatch || githubMatch || portfolioMatch) {
    qualityScore += 7;
    atsScore += 5;
  } else {
    recommendations.push({
      id: 'rec-links',
      category: 'contact',
      severity: 'medium',
      title: 'Add LinkedIn, GitHub, or portfolio URL',
      detail: 'Including verified public links increases recruiter response rates and validates your work.',
    });
  }

  if (skills.length >= 8) {
    qualityScore += 18;
    atsScore += 20;
  } else if (skills.length >= 4) {
    qualityScore += 11;
    atsScore += 12;
    recommendations.push({
      id: 'rec-skills',
      category: 'skills',
      severity: 'medium',
      title: 'Expand structured Skills section',
      detail: `Only ${skills.length} recognized keywords were detected. Group verified frameworks, tools, and domain competencies under a dedicated Skills heading.`,
    });
  } else {
    recommendations.push({
      id: 'rec-skills-low',
      category: 'skills',
      severity: 'high',
      title: 'Low ATS keyword density',
      detail: 'Add a clear comma-separated Skills section using exact industry terminology for tools you genuinely know.',
    });
  }

  if (sectionsDetected.length >= 4) {
    qualityScore += 12;
    atsScore += 15;
  } else {
    qualityScore += sectionsDetected.length * 2;
    atsScore += sectionsDetected.length * 3;
    recommendations.push({
      id: 'rec-sections',
      category: 'structure',
      severity: 'medium',
      title: 'Use standard ATS section headings',
      detail: `Detected sections: ${sectionsDetected.join(', ') || 'None'}. Include standard headings: Summary, Skills, Experience, Education, and Projects.`,
    });
  }

  if (hasMetrics) {
    qualityScore += 12;
    atsScore += 5;
  } else {
    recommendations.push({
      id: 'rec-metrics',
      category: 'impact',
      severity: 'high',
      title: 'Quantify your real achievements',
      detail: 'Add measurable figures from your actual work (e.g. % speed gain, user scale, uptime, or hours saved) to turn duties into impact.',
    });
  }

  if (hasActionVerbs) {
    qualityScore += 6;
    atsScore += 5;
  } else {
    recommendations.push({
      id: 'rec-verbs',
      category: 'impact',
      severity: 'low',
      title: 'Start experience bullets with strong action verbs',
      detail: 'Lead bullet points with active ownership verbs such as Architected, Delivered, Reduced, Automated, or Led.',
    });
  }

  if (wordCount >= 220 && wordCount <= 1100) {
    qualityScore += 8;
    atsScore += 5;
  } else if (wordCount < 220) {
    recommendations.push({
      id: 'rec-length-short',
      category: 'ats',
      severity: 'medium',
      title: 'Resume text appears brief for ATS parsing',
      detail: `Extracted ${wordCount} words. Ensure your PDF uses selectable text (not a scanned image) and includes concrete experience details.`,
    });
  } else {
    recommendations.push({
      id: 'rec-length-long',
      category: 'structure',
      severity: 'low',
      title: 'Consider tightening length for 1–2 page readability',
      detail: `Extracted ${wordCount} words. Keep the most recent and relevant achievements concise and scannable.`,
    });
  }

  qualityScore = Math.min(100, Math.max(15, qualityScore));
  atsScore = Math.min(100, Math.max(15, atsScore));

  const missingSkills = HIGH_DEMAND_COMPLEMENTARY_SKILLS.filter(
    (s) => !lowerSkills.has(s.toLowerCase())
  ).slice(0, 6);

  return {
    parsedData: {
      contact: {
        name: likelyName,
        email: emailMatch?.[0],
        phone: phoneMatch?.[0],
        location: locationLine,
        linkedin: linkedinMatch ? (linkedinMatch[0].startsWith('http') ? linkedinMatch[0] : `https://${linkedinMatch[0]}`) : undefined,
        github: githubMatch ? (githubMatch[0].startsWith('http') ? githubMatch[0] : `https://${githubMatch[0]}`) : undefined,
        portfolio: portfolioMatch?.[0],
      },
      summary,
      skills,
      education,
      experience,
      certifications,
      projects,
      suggestedTitles: suggestedTitles.slice(0, 5),
      estimatedYearsExperience,
      wordCount,
      sectionsDetected,
    },
    qualityScore,
    atsScore,
    missingSkills,
    recommendations,
  };
}

export function generateDownloadableResumePdf(profile: UserProfile, filename = 'CareerPilot-Resume.pdf'): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 46;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 52;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(11, 22, 44);
  doc.text(profile.fullName || 'Candidate Resume', margin, y);
  y += 18;

  if (profile.headline) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(5, 150, 105);
    doc.text(profile.headline, margin, y);
    y += 15;
  }

  const contactParts = [
    profile.email,
    profile.phone,
    profile.location || [profile.city, profile.country].filter(Boolean).join(', '),
    profile.linkedinUrl,
    profile.githubUrl,
  ].filter(Boolean);

  if (contactParts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const contactLines = doc.splitTextToSize(contactParts.join('  •  '), maxWidth);
    doc.text(contactLines, margin, y);
    y += contactLines.length * 12 + 8;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  const sectionHeader = (title: string) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 22, 44);
    doc.text(title.toUpperCase(), margin, y);
    y += 6;
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(1.2);
    doc.line(margin, y, margin + 44, y);
    doc.setLineWidth(0.5);
    y += 14;
  };

  if (profile.summary) {
    sectionHeader('Professional Summary');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(profile.summary, maxWidth);
    doc.text(lines, margin, y);
    y += lines.length * 13 + 12;
  }

  if (profile.skills.length > 0) {
    sectionHeader('Core Skills');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(profile.skills.join('  •  '), maxWidth);
    doc.text(lines, margin, y);
    y += lines.length * 13 + 12;
  }

  if (profile.experience.length > 0) {
    sectionHeader('Work Experience');
    for (const exp of profile.experience) {
      ensureSpace(48);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${exp.role} — ${exp.company}`, margin, y);
      const dates = [exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ');
      if (dates) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(dates, pageWidth - margin, y, { align: 'right' });
      }
      y += 14;

      if (exp.summary) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
        const sLines = doc.splitTextToSize(exp.summary, maxWidth);
        doc.text(sLines, margin, y);
        y += sLines.length * 12 + 4;
      }

      for (const h of exp.highlights) {
        ensureSpace(20);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
        const hLines = doc.splitTextToSize(`•  ${h}`, maxWidth - 10);
        doc.text(hLines, margin + 8, y);
        y += hLines.length * 12 + 2;
      }
      y += 8;
    }
  }

  if (profile.education.length > 0) {
    sectionHeader('Education');
    for (const edu of profile.education) {
      ensureSpace(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.degree, margin, y);
      if (edu.endYear) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(edu.endYear, pageWidth - margin, y, { align: 'right' });
      }
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text([edu.institution, edu.field, edu.grade].filter(Boolean).join(' • '), margin, y);
      y += 16;
    }
  }

  if (profile.projects.length > 0) {
    sectionHeader('Key Projects');
    for (const proj of profile.projects) {
      ensureSpace(34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(proj.name, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const pLines = doc.splitTextToSize(proj.description, maxWidth);
      doc.text(pLines, margin, y);
      y += pLines.length * 12 + 8;
    }
  }

  if (profile.certifications.length > 0) {
    sectionHeader('Certifications');
    for (const cert of profile.certifications) {
      ensureSpace(18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(`•  ${cert.name}${cert.issuer ? ` — ${cert.issuer}` : ''}${cert.year ? ` (${cert.year})` : ''}`, margin, y);
      y += 14;
    }
  }

  doc.save(filename);
}
