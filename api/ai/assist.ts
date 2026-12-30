import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { executeAiAssist } from '../_lib/aiEngine.js';

const assistSchema = z.object({
  action: z.enum([
    'analyze_cv',
    'match_job',
    'cover_letter',
    'recruiter_email',
    'interview_prep',
    'improve_summary',
    'chat',
  ]),
  candidate: z.object({
    fullName: z.string().max(120).optional(),
    headline: z.string().max(200).optional(),
    summary: z.string().max(2500).optional(),
    location: z.string().max(120).optional(),
    yearsExperience: z.number().min(0).max(70).optional(),
    educationLevel: z.string().max(120).optional(),
    skills: z.array(z.string().max(60)).max(80).optional(),
    experience: z
      .array(
        z.object({
          role: z.string().max(140),
          company: z.string().max(140),
          duration: z.string().max(80).optional(),
          highlights: z.array(z.string().max(400)).max(10).optional(),
        })
      )
      .max(20)
      .optional(),
    education: z
      .array(
        z.object({
          degree: z.string().max(160),
          institution: z.string().max(160),
          year: z.string().max(40).optional(),
        })
      )
      .max(10)
      .optional(),
    resumeText: z.string().max(15000).optional(),
  }),
  jobTitle: z.string().max(180).optional(),
  company: z.string().max(160).optional(),
  jobDescription: z.string().max(10000).optional(),
  recruiterName: z.string().max(120).optional(),
  emailType: z.enum(['application', 'follow_up', 'cold_outreach', 'thank_you']).optional(),
  tone: z.enum(['executive', 'confident', 'concise', 'warm']).optional(),
  prompt: z.string().max(2000).optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const parsed = assistSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid AI assistant request payload',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const result = await executeAiAssist(parsed.data);
    return res.status(200).json(result);
  } catch (error) {
    console.error('[api/ai/assist] error:', error);
    return res.status(500).json({ error: 'AI assistant request failed. Please try again.' });
  }
}
