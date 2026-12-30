import type { JobListing, JobMatchBreakdown, UserProfile } from '@/types/career';

const LEVEL_REQUIRED_YEARS: Record<JobListing['experienceLevel'], { min: number; label: string }> = {
  entry: { min: 0, label: 'Entry / Junior (0–2 yrs)' },
  mid: { min: 2, label: 'Mid-Level (2–5 yrs)' },
  senior: { min: 5, label: 'Senior (5+ yrs)' },
  lead: { min: 7, label: 'Lead / Staff (7+ yrs)' },
};

const DEGREE_RANK: Record<string, number> = {
  '': 1,
  'high school': 1,
  diploma: 2,
  associate: 2,
  bachelor: 3,
  bs: 3,
  ba: 3,
  bsc: 3,
  master: 4,
  ms: 4,
  ma: 4,
  msc: 4,
  mba: 4,
  phd: 5,
  doctorate: 5,
};

function getDegreeRank(input: string): number {
  const lower = (input || '').toLowerCase();
  for (const [key, rank] of Object.entries(DEGREE_RANK)) {
    if (key && lower.includes(key)) return rank;
  }
  return 1;
}

function detectRequiredEducation(description: string): { rank: number; label: string } {
  const lower = description.toLowerCase();
  if (/\b(ph\.?d|doctorate)\b/.test(lower)) return { rank: 5, label: 'PhD / Doctorate preferred' };
  if (/\b(master'?s|m\.?sc|m\.?s\.?\s+degree|mba)\b/.test(lower)) return { rank: 4, label: "Master's degree mentioned" };
  if (/\b(bachelor'?s|b\.?sc|b\.?s\.?\s+degree|undergraduate degree|computer science degree)\b/.test(lower)) {
    return { rank: 3, label: "Bachelor's degree mentioned" };
  }
  return { rank: 1, label: 'No strict degree requirement listed' };
}

export function calculateJobMatch(job: JobListing, profile: UserProfile | null): JobMatchBreakdown {
  if (!profile) {
    return {
      overallScore: 50,
      skillsScore: 50,
      experienceScore: 50,
      educationScore: 70,
      locationScore: 60,
      salaryScore: 60,
      matchingSkills: [],
      missingSkills: job.requiredSkills.slice(0, 6),
      educationCompatibility: 'Complete your profile to evaluate education fit.',
      experienceCompatibility: 'Add your years of experience for accurate seniority scoring.',
      locationCompatibility: `Role is ${job.workMode} (${job.location}).`,
      salaryCompatibility: job.salaryMin ? 'Compare with your salary expectations in Profile.' : 'Salary not disclosed by employer.',
      reasons: ['Upload a CV or complete your profile skills to unlock personalized match scoring.'],
      improvements: ['Add verified technical & domain skills to your profile.'],
    };
  }

  const userSkillsNorm = new Set(profile.skills.map((s) => s.trim().toLowerCase()));
  const jobSkills = job.requiredSkills.length > 0 ? job.requiredSkills : job.tags;

  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const sk of jobSkills) {
    const skLower = sk.toLowerCase();
    const matched =
      userSkillsNorm.has(skLower) ||
      Array.from(userSkillsNorm).some((us) => us.includes(skLower) || skLower.includes(us));
    if (matched) matchingSkills.push(sk);
    else missingSkills.push(sk);
  }

  // 1. Skills Score (45%)
  let skillsScore = 55;
  if (jobSkills.length > 0) {
    skillsScore = Math.round((matchingSkills.length / jobSkills.length) * 100);
  } else if (profile.skills.length > 0) {
    // Fallback title overlap
    const titleLower = job.title.toLowerCase();
    const roleMatch = profile.preferredRoles.some((r) => titleLower.includes(r.toLowerCase()));
    skillsScore = roleMatch ? 82 : 62;
  }

  // 2. Experience Score (20%)
  const reqExp = LEVEL_REQUIRED_YEARS[job.experienceLevel];
  const userYears = profile.yearsExperience || 0;
  let experienceScore = 100;
  let experienceCompatibility = `Matches ${reqExp.label} with your ${userYears} yr(s) experience.`;
  if (userYears >= reqExp.min) {
    experienceScore = 100;
  } else if (reqExp.min - userYears === 1) {
    experienceScore = 80;
    experienceCompatibility = `Close fit: ${userYears} yr(s) vs ${reqExp.label}. Highlight high-impact projects.`;
  } else if (reqExp.min - userYears === 2) {
    experienceScore = 62;
    experienceCompatibility = `Stretch role: ${userYears} yr(s) vs ${reqExp.label}.`;
  } else {
    experienceScore = 40;
    experienceCompatibility = `Seniority gap: role targets ${reqExp.label} while profile lists ${userYears} yr(s).`;
  }

  // 3. Education Score (10%)
  const reqEdu = detectRequiredEducation(job.description);
  const userEduRank = Math.max(
    getDegreeRank(profile.educationLevel),
    ...profile.education.map((e) => getDegreeRank(e.degree)),
    1
  );
  let educationScore = 100;
  let educationCompatibility = reqEdu.label;
  if (reqEdu.rank <= 1) {
    educationScore = 95;
    educationCompatibility = 'No formal degree barrier detected; skills & portfolio lead.';
  } else if (userEduRank >= reqEdu.rank) {
    educationScore = 100;
    educationCompatibility = `Meets requirement (${reqEdu.label}).`;
  } else {
    educationScore = 65;
    educationCompatibility = `${reqEdu.label}; equivalent practical experience often accepted.`;
  }

  // 4. Location & Work Mode Score (15%)
  let locationScore = 70;
  let locationCompatibility = `${job.workMode.toUpperCase()} • ${job.location}`;
  const empPrefs = profile.employmentPreferences.map((p) => p.toLowerCase());
  const prefCountries = profile.preferredCountries.map((c) => c.toLowerCase());
  const prefLocations = [...profile.preferredLocations, profile.city, profile.country]
    .filter(Boolean)
    .map((l) => l.toLowerCase());

  if (job.workMode === 'remote' && (empPrefs.includes('remote') || empPrefs.length === 0)) {
    const locLower = job.location.toLowerCase();
    const isWorldwide = /worldwide|anywhere|global|remote/i.test(locLower);
    const matchesCountry = prefCountries.some((c) => locLower.includes(c)) || (profile.country && locLower.includes(profile.country.toLowerCase()));
    locationScore = isWorldwide || matchesCountry ? 100 : 80;
    locationCompatibility = isWorldwide
      ? 'Strong remote compatibility (global/worldwide friendly).'
      : matchesCountry
      ? `Remote match aligned with ${job.location}.`
      : `Remote role with geographic focus (${job.location}); confirm timezone/region eligibility.`;
  } else if (prefLocations.some((l) => job.location.toLowerCase().includes(l))) {
    locationScore = 95;
    locationCompatibility = `Matches your preferred location (${job.location}).`;
  } else if (empPrefs.includes(job.workMode)) {
    locationScore = 75;
    locationCompatibility = `Matches your ${job.workMode} preference (${job.location}).`;
  } else {
    locationScore = 50;
    locationCompatibility = `Different location/mode (${job.workMode} in ${job.location}) from saved preferences.`;
  }

  // 5. Salary Score (10%)
  let salaryScore = 75;
  let salaryCompatibility = 'Compensation not listed by employer.';
  if (job.salaryMin || job.salaryMax) {
    const jobHigh = job.salaryMax ?? job.salaryMin ?? 0;
    const jobLow = job.salaryMin ?? jobHigh;
    if (profile.salaryMin && profile.salaryMin > 0) {
      if (jobHigh >= profile.salaryMin) {
        salaryScore = 100;
        salaryCompatibility = `Listed range (${job.salaryCurrency} ${jobLow.toLocaleString()}–${jobHigh.toLocaleString()}) meets your minimum target.`;
      } else if (jobHigh >= profile.salaryMin * 0.85) {
        salaryScore = 72;
        salaryCompatibility = `Slightly below target (${job.salaryCurrency} ${jobHigh.toLocaleString()} vs ${profile.salaryMin.toLocaleString()}).`;
      } else {
        salaryScore = 45;
        salaryCompatibility = `Below stated salary minimum (${job.salaryCurrency} ${jobHigh.toLocaleString()}).`;
      }
    } else {
      salaryScore = 85;
      salaryCompatibility = `Transparent salary posted: ${job.salaryCurrency} ${jobLow.toLocaleString()}${jobHigh > jobLow ? `–${jobHigh.toLocaleString()}` : ''}.`;
    }
  }

  // Preferred role boost (up to +6 bonus capped at 100)
  const roleBoost = profile.preferredRoles.some((r) =>
    r.trim().length > 2 && job.title.toLowerCase().includes(r.trim().toLowerCase())
  )
    ? 6
    : 0;

  const weighted =
    skillsScore * 0.45 +
    experienceScore * 0.2 +
    educationScore * 0.1 +
    locationScore * 0.15 +
    salaryScore * 0.1 +
    roleBoost;

  const overallScore = Math.min(100, Math.max(15, Math.round(weighted)));

  const reasons: string[] = [];
  if (matchingSkills.length > 0) {
    reasons.push(`Matches ${matchingSkills.length} verified skill(s): ${matchingSkills.slice(0, 5).join(', ')}.`);
  }
  if (roleBoost > 0) {
    reasons.push(`Title directly aligns with your target role preferences.`);
  }
  if (experienceScore >= 80) {
    reasons.push(experienceCompatibility);
  }
  if (locationScore >= 80) {
    reasons.push(locationCompatibility);
  }
  if (reasons.length === 0) {
    reasons.push('Relevant industry listing based on current search criteria.');
  }

  const improvements: string[] = [];
  if (missingSkills.length > 0) {
    improvements.push(`Highlight or upskill in missing keywords: ${missingSkills.slice(0, 4).join(', ')}.`);
  }
  if (experienceScore < 80) {
    improvements.push('Emphasize ownership, architectural decisions, and measurable project outcomes to bridge seniority expectations.');
  }
  if (profile.skills.length < 6) {
    improvements.push('Add more of your verified tools and frameworks in Profile to improve matching accuracy.');
  }
  if (improvements.length === 0) {
    improvements.push('Tailor your cover letter to mirror the exact impact priorities in the job description.');
  }

  return {
    overallScore,
    skillsScore,
    experienceScore,
    educationScore,
    locationScore,
    salaryScore,
    matchingSkills,
    missingSkills,
    educationCompatibility,
    experienceCompatibility,
    locationCompatibility,
    salaryCompatibility,
    reasons,
    improvements,
  };
}
