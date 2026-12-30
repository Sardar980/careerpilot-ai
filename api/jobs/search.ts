import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { searchAllJobProviders } from '../_lib/jobProviders.js';

const querySchema = z.object({
  query: z.string().max(160).optional(),
  title: z.string().max(160).optional(),
  country: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  workMode: z.enum(['all', 'remote', 'hybrid', 'onsite']).optional(),
  employmentType: z.enum(['all', 'full-time', 'part-time', 'contract', 'internship']).optional(),
  experienceLevel: z.enum(['all', 'entry', 'mid', 'senior', 'lead']).optional(),
  salaryMin: z.coerce.number().min(0).max(2000000).optional(),
  company: z.string().max(120).optional(),
  datePosted: z.enum(['all', '24h', '7d', '30d']).optional(),
  provider: z.string().max(40).optional(),
  sort: z.enum(['relevance', 'date']).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 's-maxage=180, stale-while-revalidate=300');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const rawInput = req.method === 'POST' ? (req.body ?? {}) : req.query;
    const flatInput: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawInput as Record<string, unknown>)) {
      flatInput[k] = Array.isArray(v) ? v[0] : v;
    }

    const parsed = querySchema.safeParse(flatInput);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid search filters',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const data = await searchAllJobProviders(parsed.data);
    return res.status(200).json(data);
  } catch (error) {
    console.error('[api/jobs/search] error:', error);
    return res.status(500).json({
      error: 'Unable to fetch live jobs right now. Please retry shortly.',
    });
  }
}
