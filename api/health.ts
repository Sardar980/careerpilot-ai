import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAiProviderStatus } from './_lib/aiEngine.js';
import { getEmailProviderStatus } from './_lib/resendMailer.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ai = getAiProviderStatus();
  const email = getEmailProviderStatus();

  return res.status(200).json({
    status: 'ok',
    service: 'CAREERPILOT AI',
    branding: 'CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS',
    timestamp: new Date().toISOString(),
    ai,
    emailDelivery: {
      ...email,
      authCallbackPath: '/auth/callback',
      resetPasswordPath: '/auth/reset-password',
      supabaseAuthHandlesVerification: true,
    },
    jobProviders: {
      remotive: 'live',
      arbeitnow: 'live',
      jobicy: 'live',
      adzuna: process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY ? 'live' : 'unconfigured',
      jsearch: process.env.RAPIDAPI_KEY ? 'live' : 'unconfigured',
    },
    accountDeletionAdminReady: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
  });
}
