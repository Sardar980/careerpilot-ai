/**
 * Server-side Transactional Email Helper (Resend HTTPS API)
 * Used for supplementary security notifications (e.g., password changed confirmation).
 * Primary auth emails (signup confirmation, recovery, email change) are sent by
 * Supabase Auth via Custom SMTP (Resend: smtp.resend.com).
 *
 * NEVER exposes keys to frontend code and NEVER claims delivery when unconfigured.
 */

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: 'resend' | 'unconfigured';
  messageId?: string;
  reason?: string;
}

export function getEmailProviderStatus() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromAddress = (process.env.EMAIL_FROM || '').trim();
  const senderName = (process.env.EMAIL_SENDER_NAME || 'CareerPilot AI').trim();

  return {
    resendApiKeyConfigured: Boolean(apiKey),
    senderConfigured: Boolean(fromAddress),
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
}): Promise<EmailDeliveryResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromAddress = (process.env.EMAIL_FROM || '').trim();
  const senderName = (process.env.EMAIL_SENDER_NAME || 'CareerPilot AI').trim();

  if (!apiKey || !fromAddress) {
    return {
      delivered: false,
      provider: 'unconfigured',
      reason:
        'Server Resend credentials (RESEND_API_KEY and verified EMAIL_FROM) are not configured yet.',
    };
  }

  const from = fromAddress.includes('<') ? fromAddress : `${senderName} <${fromAddress}>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (!res.ok) {
      return {
        delivered: false,
        provider: 'resend',
        reason: data.message || data.name || `Resend HTTP ${res.status}`,
      };
    }

    return {
      delivered: true,
      provider: 'resend',
      messageId: data.id,
    };
  } catch (err) {
    return {
      delivered: false,
      provider: 'resend',
      reason: err instanceof Error ? err.message : 'Network error contacting Resend API',
    };
  }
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
