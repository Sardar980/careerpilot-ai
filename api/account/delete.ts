import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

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
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(501).json({
      error: 'Server admin key not configured for permanent auth user removal. Your application data has been cleared; contact support or configure SUPABASE_SERVICE_ROLE_KEY to also delete the auth identity.',
    });
  }

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }

    const userId = userData.user.id;

    // Remove private resume files from Storage
    const { data: files } = await admin.storage.from('cp-resumes').list(userId);
    if (files && files.length > 0) {
      await admin.storage.from('cp-resumes').remove(files.map((f) => `${userId}/${f.name}`));
    }

    // Delete auth user (cascades to all cp_* tables via ON DELETE CASCADE)
    const { error: deleteErr } = await admin.auth.admin.deleteUser(userId);
    if (deleteErr) {
      return res.status(500).json({ error: deleteErr.message });
    }

    return res.status(200).json({ deleted: true });
  } catch (error) {
    console.error('[api/account/delete] error:', error);
    return res.status(500).json({ error: 'Failed to delete account' });
  }
}
