/**
 * Server-side Transactional Email Helper (Resend HTTPS API)
 *
 * Supports two strictly separated modes:
 * 1. `development-onboarding`: Uses `CareerPilot AI <onboarding@resend.dev>` ONLY for
 *    permitted testing to the single explicitly configured `RESEND_DEV_OWNER_EMAIL`.
 *    Arbitrary recipients are strictly rejected. Never claims production SMTP is ready.
 * 2. `production-verified`: Uses a verified custom sender domain in `EMAIL_FROM`
 *    (non-resend.dev).
 *
 * Supabase Auth signup confirmation and password recovery remain completely unchanged
 * until a verified production sender domain is configured in Supabase Custom SMTP.
 *
 * NEVER exposes keys to frontend code and NEVER claims delivery when unconfigured.
 */

export type ResendMode = 'production-verified' | 'development-onboarding' | 'unconfigured';

export interface EmailDeliveryResult {
  delivered: boolean;
  mode: ResendMode;
  provider: 'resend' | 'unconfigured';
  from?: string;
  to?: string;
  messageId?: string;
  httpStatus?: number;
  reason?: string;
}

export interface ResendEmailEventStatus {
  ok: boolean;
  httpStatus?: number;
  id?: string;
  from?: string;
  to?: string[];
  subject?: string;
  createdAt?: string;
  lastEvent?: string;
  error?: string;
}

export const RESEND_ONBOARDING_SENDER = 'onboarding@resend.dev';

export function getEmailProviderStatus() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromAddress = (process.env.EMAIL_FROM || '').trim();
  const senderName = (process.env.EMAIL_SENDER_NAME || 'CareerPilot AI').trim();
  const devOwnerEmail = (process.env.RESEND_DEV_OWNER_EMAIL || '').trim().toLowerCase();
  const devModeFlag = (process.env.RESEND_DEV_MODE || '').trim().toLowerCase() === 'true';

  const hasCustomDomainSender = Boolean(
    fromAddress && !fromAddress.toLowerCase().includes('resend.dev')
  );

  let mode: ResendMode = 'unconfigured';
  if (apiKey && hasCustomDomainSender) {
    mode = 'production-verified';
  } else if (apiKey && (devModeFlag || Boolean(devOwnerEmail))) {
    mode = 'development-onboarding';
  }

  return {
    mode,
    resendApiKeyConfigured: Boolean(apiKey),
    senderConfigured: hasCustomDomainSender,
    devOnboardingActive: mode === 'development-onboarding',
    devOwnerRecipientConfigured: Boolean(devOwnerEmail),
    productionSmtpConfigured: false, // Supabase Custom SMTP requires verified domain in Supabase Dashboard
    senderName,
    customSmtpRecommendedHost: 'smtp.resend.com',
    customSmtpPorts: [465, 587],
  };
}

export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  allowDevOnboarding?: boolean;
}): Promise<EmailDeliveryResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const rawFrom = (process.env.EMAIL_FROM || '').trim();
  const senderName = (process.env.EMAIL_SENDER_NAME || 'CareerPilot AI').trim();
  const devOwnerEmail = (process.env.RESEND_DEV_OWNER_EMAIL || '').trim().toLowerCase();
  const targetEmail = params.to.trim().toLowerCase();

  if (!apiKey) {
    return {
      delivered: false,
      mode: 'unconfigured',
      provider: 'unconfigured',
      reason: 'RESEND_API_KEY is not configured in server environment variables.',
    };
  }

  const hasCustomDomainSender = Boolean(rawFrom && !rawFrom.toLowerCase().includes('resend.dev'));

  let mode: ResendMode;
  let from: string;

  if (hasCustomDomainSender) {
    mode = 'production-verified';
    from = rawFrom.includes('<') ? rawFrom : `${senderName} <${rawFrom}>`;
  } else {
    // Development-mode onboarding@resend.dev strict guardrails
    if (!params.allowDevOnboarding) {
      return {
        delivered: false,
        mode: 'unconfigured',
        provider: 'unconfigured',
        reason:
          'No verified production sender domain configured (EMAIL_FROM). onboarding@resend.dev is restricted to explicit development testing only.',
      };
    }

    if (!devOwnerEmail) {
      return {
        delivered: false,
        mode: 'development-onboarding',
        provider: 'resend',
        reason:
          'RESEND_DEV_OWNER_EMAIL must be set on the server to use onboarding@resend.dev safely.',
      };
    }

    if (targetEmail !== devOwnerEmail) {
      return {
        delivered: false,
        mode: 'development-onboarding',
        provider: 'resend',
        reason:
          'Development mode (onboarding@resend.dev) blocks arbitrary recipients. Only the configured Resend account owner email is permitted.',
      };
    }

    mode = 'development-onboarding';
    from = `${senderName} <${RESEND_ONBOARDING_SENDER}>`;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [targetEmail],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!res.ok) {
      return {
        delivered: false,
        mode,
        provider: 'resend',
        from,
        to: targetEmail,
        httpStatus: res.status,
        reason: data.message || data.name || `Resend HTTP ${res.status}`,
      };
    }

    return {
      delivered: true,
      mode,
      provider: 'resend',
      from,
      to: targetEmail,
      messageId: data.id,
      httpStatus: res.status,
    };
  } catch (err) {
    return {
      delivered: false,
      mode,
      provider: 'resend',
      from,
      to: targetEmail,
      reason: err instanceof Error ? err.message : 'Network error contacting Resend API',
    };
  }
}

export async function getResendEmailStatus(emailId: string): Promise<ResendEmailEventStatus> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const cleanId = emailId.trim();

  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY is not configured on the server.' };
  }
  if (!cleanId || !/^[a-zA-Z0-9_-]{8,128}$/.test(cleanId)) {
    return { ok: false, error: 'Invalid Resend email ID format.' };
  }

  try {
    const res = await fetch(`https://api.resend.com/emails/${encodeURIComponent(cleanId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    });
    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      from?: string;
      to?: string[];
      subject?: string;
      created_at?: string;
      last_event?: string;
      message?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        httpStatus: res.status,
        error: data.message || `Resend HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      httpStatus: res.status,
      id: data.id,
      from: data.from,
      to: data.to,
      subject: data.subject,
      createdAt: data.created_at,
      lastEvent: data.last_event,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error fetching Resend email status',
    };
  }
}

export function buildDevTestEmail(ownerEmail: string, appUrl: string): {
  subject: string;
  html: string;
  text: string;
} {
  const timeUtc = new Date().toUTCString();
  const safeAppUrl = appUrl.replace(/\/$/, '');

  return {
    subject: 'CareerPilot AI — Resend Development Mode Verification Test',
    text: `CareerPilot AI — Resend Development-Mode Email Test\n\nRecipient (Resend Account Owner): ${ownerEmail}\nSender: CareerPilot AI <onboarding@resend.dev>\nMode: Development Testing Only (Not Production Custom SMTP)\nTimestamp: ${timeUtc}\nApp URL: ${safeAppUrl}\n\nSupabase Auth signup confirmation and password recovery remain unchanged until a verified custom sender domain (SPF/DKIM/DMARC) is configured.\n\nCREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS`,
    html: `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
      <tr>
        <td style="background:#0B162C;padding:24px 28px;color:#ffffff;">
          <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">CAREERPILOT <span style="color:#10B981;">AI</span></div>
          <div style="font-size:11px;color:#94a3b8;letter-spacing:0.12em;text-transform:uppercase;margin-top:4px;">Resend Development-Mode Test</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Development Email Delivery Verified</h1>
          <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
            This test confirms that CareerPilot AI&rsquo;s server-side Resend integration is connected and delivering to the permitted Resend account owner address (<strong>${ownerEmail}</strong>).
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;font-size:12px;color:#334155;margin-bottom:18px;">
            <tr><td style="padding:4px 0;"><strong>Sender:</strong> CareerPilot AI &lt;onboarding@resend.dev&gt;</td></tr>
            <tr><td style="padding:4px 0;"><strong>Mode:</strong> Development Testing Only</td></tr>
            <tr><td style="padding:4px 0;"><strong>Timestamp (UTC):</strong> ${timeUtc}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Production URL:</strong> ${safeAppUrl}</td></tr>
          </table>
          <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
            Note: Supabase Auth signup confirmation and password recovery remain unchanged until a verified production sender domain (SPF, DKIM, DMARC) is configured in Resend and Supabase Custom SMTP.
          </p>
        </td>
      </tr>
      <tr>
        <td style="background:#f1f5f9;padding:16px 28px;font-size:11px;color:#64748b;text-align:center;letter-spacing:0.08em;">
          CREATED BY SARDAR MOBEEN &bull; MOBEEN DIGITAL SOLUTIONS
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}

export function buildPasswordChangedEmailHtml(fullName: string, appUrl: string): {
  subject: string;
  html: string;
  text: string;
} {
  const safeName = (fullName || 'CareerPilot User').replace(/[<>&"]/g, '');
  const timeUtc = new Date().toUTCString();
  const resetUrl = `${appUrl.replace(/\/$/, '')}/auth/forgot-password`;

  return {
    subject: 'Your CareerPilot AI password was changed',
    text: `Hello ${safeName},\n\nYour CareerPilot AI account password was updated on ${timeUtc}.\n\nIf you made this change, no further action is needed.\nIf you did NOT authorize this change, reset your password immediately at: ${resetUrl}\n\nCREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS`,
    html: `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
      <tr>
        <td style="background:#0B162C;padding:24px 28px;color:#ffffff;">
          <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">CAREERPILOT <span style="color:#10B981;">AI</span></div>
          <div style="font-size:11px;color:#94a3b8;letter-spacing:0.12em;text-transform:uppercase;margin-top:4px;">Security Notification</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Password Updated Successfully</h1>
          <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
          <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">Your CareerPilot AI account password was changed on <strong>${timeUtc}</strong>.</p>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">If you made this change, you can safely ignore this email. If you did not authorize this update, secure your account immediately:</p>
          <a href="${resetUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:10px;">Reset Password Immediately</a>
        </td>
      </tr>
      <tr>
        <td style="background:#f1f5f9;padding:16px 28px;font-size:11px;color:#64748b;text-align:center;letter-spacing:0.08em;">
          CREATED BY SARDAR MOBEEN &bull; MOBEEN DIGITAL SOLUTIONS
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
