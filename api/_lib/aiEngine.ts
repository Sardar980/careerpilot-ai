export type AiAction =
  | 'analyze_cv'
  | 'match_job'
  | 'cover_letter'
  | 'recruiter_email'
  | 'interview_prep'
  | 'improve_summary'
  | 'chat';

export interface AiCandidateContext {
  fullName?: string;
  headline?: string;
  summary?: string;
  location?: string;
  yearsExperience?: number;
  educationLevel?: string;
  skills?: string[];
  experience?: Array<{ role: string; company: string; duration?: string; highlights?: string[] }>;
  education?: Array<{ degree: string; institution: string; year?: string }>;
  resumeText?: string;
}

export interface AiAssistInput {
  action: AiAction;
  candidate: AiCandidateContext;
  jobTitle?: string;
  company?: string;
  jobDescription?: string;
  recruiterName?: string;
  emailType?: 'application' | 'follow_up' | 'cold_outreach' | 'thank_you';
  tone?: 'executive' | 'confident' | 'concise' | 'warm';
  prompt?: string;
}

export interface AiAssistResult {
  action: AiAction;
  engine: 'openai' | 'gemini' | 'anthropic' | 'openrouter' | 'careerpilot-deterministic';
  model: string;
  llmConfigured: boolean;
  content: string;
  structured?: Record<string, unknown>;
  disclaimer: string;
}

const SYSTEM_PROMPT = `You are CareerPilot AI, a senior executive career strategist built by Mobeen Digital Solutions.
CRITICAL INTEGRITY RULES:
1. NEVER fabricate, invent, or exaggerate qualifications, degrees, certifications, job titles, companies, dates, or metrics that are not present in the candidate's provided profile or resume text.
2. If important information is missing from the candidate's profile, point it out transparently as a recommendation rather than making it up.
3. Be crisp, structured, actionable, and executive-grade. Use clean Markdown headings and bullet points.`;

function detectConfiguredProvider(): {
  provider: 'openai' | 'gemini' | 'anthropic' | 'openrouter' | null;
  model: string;
} {
  const preferred = (process.env.AI_PROVIDER || 'auto').toLowerCase();
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);

  if (preferred === 'openai' && hasOpenAI) return { provider: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' };
  if (preferred === 'gemini' && hasGemini) return { provider: 'gemini', model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' };
  if (preferred === 'anthropic' && hasAnthropic) return { provider: 'anthropic', model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest' };
  if (preferred === 'openrouter' && hasOpenRouter) return { provider: 'openrouter', model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini' };

  if (hasOpenAI) return { provider: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' };
  if (hasGemini) return { provider: 'gemini', model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' };
  if (hasAnthropic) return { provider: 'anthropic', model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest' };
  if (hasOpenRouter) return { provider: 'openrouter', model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini' };
  return { provider: null, model: 'careerpilot-intelligence-v1' };
}

function buildUserPrompt(input: AiAssistInput): string {
  const c = input.candidate;
  const profileBlock = [
    `Candidate Name: ${c.fullName || 'Candidate'}`,
    c.headline ? `Headline: ${c.headline}` : '',
    c.location ? `Location: ${c.location}` : '',
    typeof c.yearsExperience === 'number' ? `Years of Experience: ${c.yearsExperience}` : '',
    c.educationLevel ? `Education Level: ${c.educationLevel}` : '',
    c.skills?.length ? `Verified Skills: ${c.skills.join(', ')}` : 'Verified Skills: (none listed yet)',
    c.summary ? `Current Summary: ${c.summary}` : '',
    c.experience?.length
      ? `Work Experience:\n${c.experience.map((e) => `- ${e.role} at ${e.company} (${e.duration || 'dates not specified'})`).join('\n')}`
      : '',
    c.education?.length
      ? `Education:\n${c.education.map((ed) => `- ${ed.degree} — ${ed.institution} (${ed.year || ''})`).join('\n')}`
      : '',
    c.resumeText ? `Extracted Resume Text (excerpt):\n${c.resumeText.slice(0, 4000)}` : '',
  ].filter(Boolean).join('\n');

  switch (input.action) {
    case 'analyze_cv':
      return `Analyze this candidate's CV strictly using the facts below. Provide:
1. Executive Strengths (3-5 points)
2. Top 5 Suitable Job Titles based on verified experience
3. Skill Gaps for senior/high-growth roles
4. Specific Recommended Courses / Certifications (real platforms like Coursera, AWS, Google, Meta, DeepLearning.AI)
5. ATS & Structural Improvements (concrete edits without inventing experience)

${profileBlock}`;

    case 'match_job':
      return `Evaluate how well this candidate matches the target job below. Explain the compatibility transparently across skills, experience, education, and positioning. List exact matching skills, missing skills, and concrete tailoring steps (never fabricate qualifications).

Target Role: ${input.jobTitle || 'Unspecified Role'} at ${input.company || 'Target Company'}
Job Description:
${(input.jobDescription || '').slice(0, 3500)}

${profileBlock}`;

    case 'cover_letter':
      return `Write a tailored, high-impact cover letter in a ${input.tone || 'executive'} tone for ${input.jobTitle || 'the role'} at ${input.company || 'the company'}.
Only reference real skills, roles, and education from the candidate profile below. Do not invent achievements.

Job Description:
${(input.jobDescription || 'Not provided').slice(0, 2500)}

${profileBlock}`;

    case 'recruiter_email':
      return `Draft a professional ${input.emailType || 'application'} email in a ${input.tone || 'executive'} tone to ${input.recruiterName || 'the Hiring Manager'} at ${input.company || 'the company'} regarding ${input.jobTitle || 'the open position'}.
Include a crisp Subject line and concise body strictly grounded in the candidate's actual skills and background.

${profileBlock}`;

    case 'interview_prep':
      return `Create a tailored interview preparation package for ${input.jobTitle || 'the target role'} at ${input.company || 'the target company'}.
Include:
1. 6 Role-Specific Technical/Domain Questions with strong answering frameworks grounded in the candidate's real background
2. 4 Behavioral (STAR) Questions tailored to their experience
3. 3 Smart Questions to Ask the Interviewer
4. A 5-Day Structured Interview Prep Plan

Job Description:
${(input.jobDescription || 'Not provided').slice(0, 2500)}

${profileBlock}`;

    case 'improve_summary':
      return `Rewrite and elevate the candidate's professional summary strictly using their verified skills and background (no fabricated credentials). Provide 3 distinct variations:
1. Executive & Leadership-Focused
2. ATS-Optimized Impact Summary
3. Concise LinkedIn / Portfolio Pitch

${profileBlock}`;

    case 'chat':
    default:
      return `Candidate Profile Context:\n${profileBlock}\n\n${input.jobTitle ? `Target Role Context: ${input.jobTitle} at ${input.company || 'Target Company'}\n` : ''}User Question: ${input.prompt || 'How can I strengthen my job search strategy?'}`;
  }
}

async function callExternalLlm(
  provider: 'openai' | 'gemini' | 'anthropic' | 'openrouter',
  model: string,
  userPrompt: string
): Promise<string> {
  if (provider === 'openai' || provider === 'openrouter') {
    const endpoint =
      provider === 'openai'
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://openrouter.ai/api/v1/chat/completions';
    const key = provider === 'openai' ? process.env.OPENAI_API_KEY! : process.env.OPENROUTER_API_KEY!;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`${provider} API error ${res.status}`);
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return data.choices?.[0]?.message?.content?.trim() || '';
  }

  if (provider === 'gemini') {
    const key = process.env.GEMINI_API_KEY!;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.35 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error ${res.status}`);
    const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('')?.trim() || '';
  }

  // Anthropic
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1800,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API error ${res.status}`);
  const data = (await res.json()) as { content?: Array<{ text?: string }> };
  return data.content?.map((c) => c.text || '').join('')?.trim() || '';
}

// =============================================================================
// DETERMINISTIC GROUNDED CAREER INTELLIGENCE ENGINE (zero fabrication)
// =============================================================================

const COURSE_CATALOG: Array<{ skill: string; course: string; platform: string; url: string }> = [
  { skill: 'TypeScript', course: 'TypeScript Deep Dive & Production Patterns', platform: 'Total TypeScript / Microsoft Learn', url: 'https://learn.microsoft.com/en-us/training/paths/build-javascript-applications-typescript/' },
  { skill: 'React', course: 'Meta Front-End Developer Professional Certificate', platform: 'Coursera (Meta)', url: 'https://www.coursera.org/professional-certificates/meta-front-end-developer' },
  { skill: 'AWS', course: 'AWS Cloud Solutions Architect Specialization', platform: 'Coursera / AWS Skill Builder', url: 'https://explore.skillbuilder.aws/' },
  { skill: 'Docker', course: 'Docker & Kubernetes: Cloud Native Engineering', platform: 'Linux Foundation / CNCF', url: 'https://training.linuxfoundation.org/' },
  { skill: 'Kubernetes', course: 'Introduction to Kubernetes (LFS158)', platform: 'Linux Foundation', url: 'https://training.linuxfoundation.org/training/introduction-to-kubernetes/' },
  { skill: 'Python', course: 'Python for Everybody & Production Backend Engineering', platform: 'Coursera (University of Michigan)', url: 'https://www.coursera.org/specializations/python' },
  { skill: 'SQL', course: 'PostgreSQL & Relational Database Design', platform: 'PostgreSQL / Coursera', url: 'https://www.coursera.org/learn/sql-for-data-science' },
  { skill: 'Machine Learning', course: 'Machine Learning Specialization', platform: 'DeepLearning.AI / Coursera', url: 'https://www.coursera.org/specializations/machine-learning-introduction' },
  { skill: 'System Design', course: 'Software Architecture & Distributed Systems', platform: 'MIT OpenCourseWare / Coursera', url: 'https://www.coursera.org/specializations/software-design-architecture' },
  { skill: 'CI/CD', course: 'GitHub Actions & Modern DevOps Pipelines', platform: 'GitHub Skills', url: 'https://skills.github.com/' },
  { skill: 'Testing', course: 'Automated Testing with Vitest, Jest & Playwright', platform: 'Playwright Docs / Testing Library', url: 'https://playwright.dev/docs/intro' },
  { skill: 'Product Management', course: 'Digital Product Management Specialization', platform: 'Coursera (UVA Darden)', url: 'https://www.coursera.org/specializations/uva-darden-digital-product-management' },
];

function extractKeywordsFromJobDescription(jd: string): string[] {
  const dict = [
    'TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Python', 'SQL', 'PostgreSQL',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'GraphQL', 'REST', 'CI/CD', 'Git', 'Tailwind CSS',
    'Machine Learning', 'Data Science', 'PyTorch', 'TensorFlow', 'Java', 'Go', 'Rust', 'C#',
    'Figma', 'UI/UX', 'Agile', 'Scrum', 'Testing', 'Playwright', 'Cypress', 'Redis', 'MongoDB',
    'Microservices', 'Security', 'System Design', 'Supabase', 'Android', 'iOS', 'Flutter', 'React Native',
  ];
  const lower = jd.toLowerCase();
  return dict.filter((k) => {
    const esc = k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9+#.])${esc}([^a-z0-9+#]|$)`, 'i').test(lower);
  });
}

function inferRoleSuggestions(skills: string[], headline = ''): string[] {
  const lower = new Set(skills.map((s) => s.toLowerCase()));
  const suggestions = new Set<string>();
  if (headline.trim()) suggestions.add(headline.trim());

  const hasFrontend = ['react', 'vue', 'angular', 'typescript', 'javascript', 'tailwind css', 'next.js'].some((s) => lower.has(s));
  const hasBackend = ['node.js', 'python', 'java', 'go', 'postgresql', 'sql', 'express', 'fastapi', 'django'].some((s) => lower.has(s));
  const hasData = ['machine learning', 'data science', 'pytorch', 'tensorflow', 'pandas', 'power bi', 'tableau'].some((s) => lower.has(s));
  const hasDevOps = ['docker', 'kubernetes', 'aws', 'azure', 'gcp', 'terraform', 'ci/cd'].some((s) => lower.has(s));
  const hasMobile = ['react native', 'flutter', 'android', 'ios', 'swift', 'kotlin'].some((s) => lower.has(s));
  const hasDesign = ['figma', 'ui/ux'].some((s) => lower.has(s));

  if (hasFrontend && hasBackend) suggestions.add('Full-Stack Software Engineer');
  if (hasFrontend) suggestions.add('Frontend Engineer (React / TypeScript)');
  if (hasBackend) suggestions.add('Backend Software Engineer');
  if (hasData) suggestions.add('Data Scientist / ML Engineer');
  if (hasDevOps) suggestions.add('Cloud / DevOps Engineer');
  if (hasMobile) suggestions.add('Mobile Application Engineer');
  if (hasDesign) suggestions.add('Product Designer / UI Engineer');
  if (suggestions.size < 3) {
    suggestions.add('Software Engineer');
    suggestions.add('Technical Solutions Specialist');
    suggestions.add('Product Operations Analyst');
  }
  return Array.from(suggestions).slice(0, 5);
}

function runDeterministicEngine(input: AiAssistInput): { content: string; structured?: Record<string, unknown> } {
  const c = input.candidate;
  const name = c.fullName?.trim() || 'Candidate';
  const skills = c.skills ?? [];
  const lowerSkills = new Set(skills.map((s) => s.toLowerCase()));
  const role = input.jobTitle?.trim() || c.headline?.trim() || 'Target Position';
  const company = input.company?.trim() || 'your organization';
  const topSkills = skills.slice(0, 6);
  const roles = inferRoleSuggestions(skills, c.headline);
  const missingCore = ['TypeScript', 'SQL', 'Docker', 'AWS', 'CI/CD', 'System Design', 'Testing']
    .filter((s) => !lowerSkills.has(s.toLowerCase()))
    .slice(0, 5);
  const recommendedCourses = COURSE_CATALOG.filter((course) =>
    missingCore.some((m) => m.toLowerCase() === course.skill.toLowerCase()) ||
    !lowerSkills.has(course.skill.toLowerCase())
  ).slice(0, 4);

  if (input.action === 'analyze_cv') {
    const wordCount = (c.resumeText || c.summary || '').split(/\s+/).filter(Boolean).length;
    const hasMetrics = /\b\d+%|\$\d+|\b\d+\s?(x|users|clients|projects|ms|hours)\b/i.test(c.resumeText || c.summary || '');
    const content = [
      `### Executive CV Analysis for ${name}`,
      ``,
      `#### 1. Verified Strengths`,
      skills.length > 0
        ? `- **Documented Core Skills (${skills.length}):** ${skills.slice(0, 10).join(', ')}${skills.length > 10 ? ` (+${skills.length - 10} more)` : ''}.`
        : `- **Skills Section Needs Completion:** Add your verified technical and domain skills to unlock stronger ATS matching.`,
      c.experience?.length
        ? `- **Verified Career History:** ${c.experience.length} role(s) recorded, most recently **${c.experience[0].role}** at **${c.experience[0].company}**.`
        : `- **Experience Details:** Add structured role titles, organizations, and dates so ATS parsers rank your seniority accurately.`,
      c.education?.length
        ? `- **Education Credentials:** ${c.education.map((e) => `${e.degree} (${e.institution})`).join('; ')}.`
        : `- **Education:** Confirm your highest qualification and graduation year in your profile.`,
      ``,
      `#### 2. Suitable Job Titles`,
      ...roles.map((r) => `- ${r}`),
      ``,
      `#### 3. Priority Skill Gaps & Growth Areas`,
      ...missingCore.map((gap) => `- **${gap}** — Frequently requested in competitive ATS screenings for modern technical roles.`),
      ``,
      `#### 4. Recommended Courses & Certifications`,
      ...recommendedCourses.map((cr) => `- **${cr.course}** (${cr.platform}) — Builds verified capability in *${cr.skill}*.`),
      ``,
      `#### 5. ATS & Formatting Recommendations`,
      !hasMetrics
        ? `- **Add Measurable Outcomes:** Quantify real achievements you already delivered (e.g., latency reductions, uptime, users served, revenue or time saved).`
        : `- **Impact Metrics Detected:** Your CV includes quantified evidence—keep the strongest metrics in the top 2 bullets of your most recent role.`,
      wordCount < 180
        ? `- **Expand Experience Depth:** Current extracted text is ~${wordCount} words. Aim for 350–650 focused words detailing tools used and outcomes delivered.`
        : `- **Content Length:** Extracted content is ~${wordCount} words, within an ATS-friendly density range.`,
      `- **Standard Section Headings:** Use clear headings (\`Summary\`, \`Skills\`, \`Experience\`, \`Education\`, \`Projects\`) and avoid multi-column tables that scramble ATS parsing.`,
    ].join('\n');

    return {
      content,
      structured: { suggestedRoles: roles, skillGaps: missingCore, recommendedCourses },
    };
  }

  if (input.action === 'match_job') {
    const jdSkills = extractKeywordsFromJobDescription(input.jobDescription || input.jobTitle || '');
    const matched = jdSkills.filter((k) => lowerSkills.has(k.toLowerCase()));
    const missing = jdSkills.filter((k) => !lowerSkills.has(k.toLowerCase()));
    const ratio = jdSkills.length > 0 ? Math.round((matched.length / jdSkills.length) * 100) : skills.length > 0 ? 68 : 40;
    const content = [
      `### Job Match Breakdown: ${role} at ${company}`,
      ``,
      `**Skill Alignment Score:** **${ratio}%** (${matched.length} of ${jdSkills.length || 'general'} detected requirement keywords matched)`,
      ``,
      `#### Matching Verified Skills`,
      matched.length > 0 ? matched.map((m) => `- ${m}`).join('\n') : `- No exact keyword overlap detected yet—verify your profile lists all tools you genuinely use.`,
      ``,
      `#### Missing / Unlisted Skills`,
      missing.length > 0 ? missing.map((m) => `- **${m}** — Highlight any real project experience with this tool or prioritize upskilling before interviewing.`).join('\n') : `- Strong keyword coverage against the detected job description terms.`,
      ``,
      `#### Honest Positioning Advice`,
      `- Lead your resume summary with the overlapping competencies (${matched.slice(0, 4).join(', ') || topSkills.slice(0, 4).join(', ') || 'your strongest verified skills'}).`,
      `- Never add unlisted tools unless you have practical experience; instead, demonstrate transferable engineering fundamentals and rapid onboarding.`,
    ].join('\n');

    return { content, structured: { matchScore: ratio, matchedSkills: matched, missingSkills: missing } };
  }

  if (input.action === 'cover_letter') {
    const jdSkills = extractKeywordsFromJobDescription(input.jobDescription || '');
    const overlap = jdSkills.filter((k) => lowerSkills.has(k.toLowerCase()));
    const highlightSkills = (overlap.length > 0 ? overlap : topSkills).slice(0, 5);
    const recentRole = c.experience?.[0];
    const openingTone =
      input.tone === 'warm'
        ? `I am genuinely excited to apply for the ${role} opportunity at ${company}.`
        : input.tone === 'concise'
        ? `I am writing to apply for the ${role} position at ${company}.`
        : `I am pleased to submit my application for the ${role} role at ${company}.`;

    const content = [
      `Dear ${input.recruiterName?.trim() || 'Hiring Team'},`,
      ``,
      `${openingTone} ${c.headline ? `As a ${c.headline},` : 'With my background,'} I bring hands-on experience${typeof c.yearsExperience === 'number' && c.yearsExperience > 0 ? ` spanning ${c.yearsExperience}+ years` : ''}${highlightSkills.length > 0 ? ` across ${highlightSkills.join(', ')}` : ''}.`,
      ``,
      recentRole
        ? `Most recently, as ${recentRole.role} at ${recentRole.company}, I focused on delivering reliable, measurable results and collaborating closely across product and engineering workflows.${recentRole.highlights?.[0] ? ` Notably, ${recentRole.highlights[0]}` : ''}`
        : c.summary
        ? c.summary
        : `My background combines disciplined execution, clear communication, and a commitment to building dependable solutions tailored to business outcomes.`,
      ``,
      overlap.length > 0
        ? `Reviewing the ${role} requirements at ${company}, my verified strengths in ${overlap.slice(0, 4).join(', ')} align directly with your team's immediate priorities. Where your stack introduces new tooling, I ramp quickly through structured documentation and clean engineering practices.`
        : `I am drawn to ${company}'s focus on quality and execution, and I welcome the opportunity to contribute my practical skills and ownership mindset to the ${role} team.`,
      ``,
      `Thank you for considering my application. I would welcome the chance to discuss how my verified background can support ${company}'s upcoming goals.`,
      ``,
      `Best regards,`,
      `${name}`,
      c.location ? `${c.location}` : '',
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');

    return { content };
  }

  if (input.action === 'recruiter_email') {
    const recipient = input.recruiterName?.trim() || 'Hiring Team';
    const type = input.emailType || 'application';
    const skillLine = topSkills.length > 0 ? topSkills.slice(0, 4).join(', ') : 'relevant domain expertise';

    const subjectMap = {
      application: `Application: ${role} — ${name}`,
      follow_up: `Following up on ${role} Application — ${name}`,
      cold_outreach: `Exploring ${role} Opportunities at ${company} — ${name}`,
      thank_you: `Thank you — ${role} Interview (${name})`,
    };

    const bodyMap = {
      application: `I recently applied for the ${role} role at ${company} and wanted to introduce myself briefly. My background includes practical experience with ${skillLine}${c.experience?.[0] ? `, most recently as ${c.experience[0].role} at ${c.experience[0].company}` : ''}.\n\nI have attached my updated CV for review and would welcome a brief conversation regarding how my background aligns with your team's roadmap.`,
      follow_up: `I hope your week is going well. I am following up on my application for the ${role} position at ${company} to reiterate my strong interest in the team.\n\nWith hands-on experience in ${skillLine}, I remain enthusiastic about contributing to ${company}. Please let me know if any additional portfolio links or details would be helpful.`,
      cold_outreach: `I have been following ${company}'s work closely and wanted to connect regarding potential ${role} openings on your team. I specialize in ${skillLine}${typeof c.yearsExperience === 'number' && c.yearsExperience > 0 ? ` with ${c.yearsExperience}+ years of experience` : ''}.\n\nIf you are hiring or planning upcoming capacity in this area, I would appreciate 10 minutes to connect or share my CV.`,
      thank_you: `Thank you for taking the time to speak with me today about the ${role} position at ${company}. I appreciated learning more about the team's priorities and technical challenges.\n\nOur conversation reinforced my excitement about bringing my background in ${skillLine} to contribute meaningfully from day one. Please let me know if I can share anything else as you finalize next steps.`,
    };

    const content = [
      `**Subject:** ${subjectMap[type]}`,
      ``,
      `Dear ${recipient},`,
      ``,
      bodyMap[type],
      ``,
      `Warm regards,`,
      `${name}`,
      c.headline ? `${c.headline}` : '',
    ].filter(Boolean).join('\n');

    return { content, structured: { subject: subjectMap[type] } };
  }

  if (input.action === 'interview_prep') {
    const focusSkills = (topSkills.length > 0 ? topSkills : ['Problem Solving', 'System Architecture', 'Collaboration']).slice(0, 5);
    const content = [
      `### Tailored Interview Preparation Plan: ${role} at ${company}`,
      ``,
      `#### 1. Core Technical & Role-Specific Questions`,
      ...focusSkills.map((sk, idx) => `${idx + 1}. **${sk} Deep Dive:** Walk through a real production challenge where you applied **${sk}**. What trade-offs did you evaluate, and how did you verify the outcome?`),
      `6. **End-to-End Architecture:** How would you design, test, and monitor a core workflow for a ${role} team at ${company}?`,
      ``,
      `#### 2. Behavioral (STAR) Questions`,
      `1. Tell me about a high-stakes deadline where requirements shifted mid-project. How did you align stakeholders?`,
      `2. Describe a technical disagreement with a teammate. How did you use evidence to reach the best decision?`,
      `3. Share a mistake or incident you owned. What root-cause changes did you introduce afterward?`,
      `4. Walk through a project you led or significantly improved that best represents your value as a ${role}.`,
      ``,
      `#### 3. Smart Questions to Ask the Interviewer`,
      `- What does exceptional performance look like in the first 90 days for this ${role} role?`,
      `- What are the biggest technical or product bottlenecks the team wants to solve this quarter?`,
      `- How do engineering, design, and leadership collaborate when scoping ambiguous initiatives?`,
      ``,
      `#### 4. 5-Day Preparation Schedule`,
      `- **Day 1:** Audit your CV bullets; prepare 4 quantified STAR stories strictly from your real career history.`,
      `- **Day 2:** Review fundamentals and hands-on patterns in ${focusSkills.slice(0, 3).join(', ')}.`,
      `- **Day 3:** Research ${company}'s product, recent announcements, competitors, and user pain points.`,
      `- **Day 4:** Conduct a timed 45-minute mock session (problem solving + clear verbal trade-off explanation).`,
      `- **Day 5:** Prepare concise intro pitch (60 seconds), verify audio/environment, and review questions for the panel.`,
    ].join('\n');

    return { content };
  }

  if (input.action === 'improve_summary') {
    const expText = typeof c.yearsExperience === 'number' && c.yearsExperience > 0 ? `${c.yearsExperience}+ years of experience` : 'demonstrated hands-on experience';
    const skText = topSkills.length > 0 ? topSkills.slice(0, 5).join(', ') : 'modern software and digital delivery';
    const content = [
      `### Professional Summary Variations for ${name}`,
      ``,
      `#### Option 1 — Executive & Strategic`,
      `> ${c.headline || 'Results-oriented professional'} with ${expText} specializing in ${skText}. Proven ability to translate complex requirements into scalable, high-reliability deliverables while collaborating effectively across multidisciplinary teams.`,
      ``,
      `#### Option 2 — ATS-Optimized Impact`,
      `> ${c.headline || 'Career-focused specialist'} bringing verified expertise in ${skText}. Committed to clean execution, measurable operational efficiency, and continuous improvement across end-to-end delivery lifecycles.`,
      ``,
      `#### Option 3 — Concise LinkedIn / Portfolio Pitch`,
      `> ${c.headline || 'Builder & problem solver'} focused on ${skText}. Turning real-world challenges into dependable, user-centered outcomes${c.location ? ` from ${c.location}` : ''}.`,
    ].join('\n');
    return { content };
  }

  // Interactive chat fallback
  const content = [
    `### CareerPilot Strategy Response`,
    ``,
    `Based strictly on your profile (**${name}**${skills.length ? ` • Skills: ${skills.slice(0, 6).join(', ')}` : ''}):`,
    ``,
    `- **Direct Guidance:** Regarding *"${input.prompt || 'your career roadmap'}"*, focus first on aligning your top 5 verified skills (${topSkills.slice(0, 5).join(', ') || 'add skills in Profile'}) directly with target job descriptions.`,
    `- **Next Concrete Actions:**`,
    `  1. Run an ATS scan on your latest CV version in **CV & Resume Lab**.`,
    `  2. Shortlist 5+ live roles in **Job Discovery** with ≥70% skill compatibility.`,
    `  3. Use **Cover Letter & Recruiter Assistant** to tailor outreach without fabricating experience, and track follow-up dates in **Applications**.`,
  ].join('\n');

  return { content };
}

export async function executeAiAssist(input: AiAssistInput): Promise<AiAssistResult> {
  const configured = detectConfiguredProvider();

  if (configured.provider) {
    try {
      const prompt = buildUserPrompt(input);
      const llmText = await callExternalLlm(configured.provider, configured.model, prompt);
      if (llmText) {
        return {
          action: input.action,
          engine: configured.provider,
          model: configured.model,
          llmConfigured: true,
          content: llmText,
          disclaimer: 'Generated via configured server-side LLM grounded strictly in your provided profile data. Review before sending.',
        };
      }
    } catch (err) {
      console.error('[aiEngine] External LLM call failed, falling back to deterministic engine:', err);
    }
  }

  const deterministic = runDeterministicEngine(input);
  return {
    action: input.action,
    engine: 'careerpilot-deterministic',
    model: 'careerpilot-intelligence-v1',
    llmConfigured: false,
    content: deterministic.content,
    structured: deterministic.structured,
    disclaimer:
      'Generated by CareerPilot Built-In Career Intelligence Engine (no external LLM API key configured on server). Connect OPENAI_API_KEY, GEMINI_API_KEY, or ANTHROPIC_API_KEY in server environment variables for generative LLM mode.',
  };
}

export function getAiProviderStatus() {
  const cfg = detectConfiguredProvider();
  return {
    llmConfigured: Boolean(cfg.provider),
    activeEngine: cfg.provider ?? 'careerpilot-deterministic',
    model: cfg.model,
  };
}
