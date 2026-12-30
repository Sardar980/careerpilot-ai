import type { User } from '@supabase/supabase-js';

export const RESEND_COOLDOWN_SECONDS = 60;

export function getCanonicalAppOrigin(): string {
  const envUrl = (import.meta.env.VITE_APP_URL || '').trim().replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    // Prefer live browser origin for localhost / preview / production parity, falling back to env URL
    if (
      window.location.origin.startsWith('http://localhost') ||
      window.location.origin.startsWith('https://')
    ) {
      return window.location.origin;
    }
  }
  return envUrl || 'https://careerpilot-ai-nine-tau.vercel.app';
}

export function getAuthCallbackUrl(nextPath = '/app/dashboard', extraParams?: Record<string, string>): string {
  const origin = getCanonicalAppOrigin();
  const url = new URL('/auth/callback', origin);
  if (nextPath) url.searchParams.set('next', nextPath);
  if (extraParams) {
    Object.entries(extraParams).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
  }
  return url.toString();
}

export function getPasswordResetCallbackUrl(): string {
  return getAuthCallbackUrl('/auth/reset-password', { flow: 'recovery' });
}

export interface ParsedAuthUrlParams {
  code: string | null;
  tokenHash: string | null;
  type: string | null;
  flow: string | null;
  next: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
}

export function parseAuthUrlParams(search: string, hash: string): ParsedAuthUrlParams {
  const q = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const h = new URLSearchParams(cleanHash);

  const pick = (key: string) => q.get(key) || h.get(key) || null;

  return {
    code: pick('code'),
    tokenHash: pick('token_hash'),
    type: pick('type'),
    flow: pick('flow'),
    next: pick('next'),
    accessToken: h.get('access_token'),
    refreshToken: h.get('refresh_token'),
    error: pick('error'),
    errorCode: pick('error_code'),
    errorDescription: pick('error_description'),
  };
}

/**
 * Supabase Auth returns HTTP 200 with user.identities = [] (empty array) when
 * signUp() is called for an email that is already registered and confirmed,
 * suppressing the confirmation email to prevent enumeration.
 */
export function isDuplicateSignupUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return Array.isArray(user.identities) && user.identities.length === 0;
}

export function isRateLimitAuthError(message: string, code?: string): boolean {
  const combined = `${message} ${code || ''}`.toLowerCase();
  return (
    combined.includes('rate limit') ||
    combined.includes('over_email_send_rate_limit') ||
    combined.includes('for security purposes, you can only request this after') ||
    combined.includes('too many requests') ||
    combined.includes('429')
  );
}

export function mapAuthErrorMessage(message: string, code?: string): string {
  const lower = `${message} ${code || ''}`.toLowerCase();

  if (lower.includes('email_address_not_authorized')) {
    return 'Email delivery to this address is blocked by Supabase default mailer restrictions. Configure Custom SMTP (Resend) in Supabase Auth settings to deliver to all Gmail addresses.';
  }
  if (isRateLimitAuthError(message, code)) {
    return 'Email sending rate limit reached. Please wait 60 seconds before requesting another email. (Note: Supabase built-in mail allows only 2 emails/hour until Custom SMTP is configured.)';
  }
  if (lower.includes('otp_expired') || lower.includes('expired')) {
    return 'This verification or recovery link has expired or was already used. Please request a fresh link below.';
  }
  if (lower.includes('code verifier') || lower.includes('pkce')) {
    return 'This link was opened in a different browser than where you started. Request a new email link or sign in with your password.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. If you already registered previously on this platform, try resetting your password.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email address is not verified yet. Open your confirmation email in Gmail or click "Resend Verification Email" below.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Please sign in or reset your password.';
  }
  if (lower.includes('same_password') || lower.includes('different from the old password')) {
    return 'Your new password must be different from your current password.';
  }
  if (lower.includes('weak_password')) {
    return 'Please choose a stronger password with at least 8 characters, uppercase, lowercase, and a number.';
  }
  if (lower.includes('access_denied')) {
    return 'This authentication link is invalid, expired, or has already been used.';
  }
  return message || 'Authentication request failed. Please try again.';
}

export function getSafeNextPath(rawNext: string | null, fallback = '/app/dashboard'): string {
  if (!rawNext) return fallback;
  // Prevent open redirects — allow only relative in-app paths
  if (rawNext.startsWith('/') && !rawNext.startsWith('//')) {
    return rawNext;
  }
  return fallback;
}
