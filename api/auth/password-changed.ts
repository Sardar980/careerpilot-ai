import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { buildPasswordChangedEmailHtml, sendResendEmail } from '../_lib/resendMailer.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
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
    return res.status(500).json({ error: 'Supabase environment not configured on server' });
  }

  try {
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user?.email) {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }

    const appUrl =
      process.env.VITE_APP_URL ||
      (req.headers.origin ? String(req.headers.origin) : 'https://careerpilot-ai-nine-tau.vercel.app');

    const fullName = String(data.user.user_metadata?.full_name || data.user.email.split('@')[0]);
    const template = buildPasswordChangedEmailHtml(fullName, appUrl);
    const result = await sendResendEmail({
      to: data.user.email,
      ...template,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('[api/auth/password-changed] error:', err);
    return res.status(500).json({ error: 'Failed to process password change notification' });
  }
}
