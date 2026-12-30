import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import {
  buildDevTestEmail,
  getEmailProviderStatus,
  getResendEmailStatus,
  sendResendEmail,
} from '../_lib/resendMailer.js';

/**
 * Safe Resend Development-Mode Test Endpoint
 *
 * Security & Compliance Guardrails:
 * - Requires a verified Supabase Bearer JWT belonging to the configured RESEND_DEV_OWNER_EMAIL.
 * - Uses `onboarding@resend.dev` strictly for permitted owner-only testing.
 * - Refuses arbitrary recipient addresses.
 * - Never exposes RESEND_API_KEY or claims production SMTP is configured.
 *
 * POST /api/email/dev-test       -> sends a dev test email to RESEND_DEV_OWNER_EMAIL
 * GET  /api/email/dev-test?id=.. -> fetches actual Resend event status for a sent email ID
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const devOwnerEmail = (process.env.RESEND_DEV_OWNER_EMAIL || '').trim().toLowerCase();
  if (!devOwnerEmail) {
    return res.status(403).json({
      error: 'Development email testing is disabled: RESEND_DEV_OWNER_EMAIL is not configured on the server.',
      status: getEmailProviderStatus(),
    });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: 'Supabase configuration missing on server' });
  }

  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userData, error: userErr } = await client.auth.getUser(token);
  if (userErr || !userData?.user?.email) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }

  if (userData.user.email.trim().toLowerCase() !== devOwnerEmail) {
    return res.status(403).json({
      error: 'Forbidden: development test emails may only be triggered by and delivered to the configured Resend account owner.',
    });
  }

  if (req.method === 'GET') {
    const rawId = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
    if (!rawId) {
      return res.status(400).json({ error: 'Missing query parameter: id' });
    }
    const eventStatus = await getResendEmailStatus(String(rawId));
    return res.status(eventStatus.ok ? 200 : eventStatus.httpStatus || 400).json({
      ...eventStatus,
      productionSmtpConfigured: false,
    });
  }

  // POST: reject any explicit body recipient that does not match RESEND_DEV_OWNER_EMAIL
  const requestedTo =
    typeof req.body?.to === 'string' ? req.body.to.trim().toLowerCase() : devOwnerEmail;
  if (requestedTo !== devOwnerEmail) {
    return res.status(403).json({
      error: 'Arbitrary recipients are prohibited in Resend development mode. Recipient must match RESEND_DEV_OWNER_EMAIL.',
    });
  }

  const appUrl =
    process.env.VITE_APP_URL || 'https://careerpilot-ai-nine-tau.vercel.app';
  const payload = buildDevTestEmail(devOwnerEmail, appUrl);

  const sendResult = await sendResendEmail({
    to: devOwnerEmail,
    ...payload,
    allowDevOnboarding: true,
  });

  const eventStatus =
    sendResult.delivered && sendResult.messageId
      ? await getResendEmailStatus(sendResult.messageId)
      : undefined;

  return res.status(sendResult.delivered ? 200 : sendResult.httpStatus || 400).json({
    ...sendResult,
    eventStatus,
    productionSmtpConfigured: false,
    supabaseAuthUnchanged: true,
  });
}
