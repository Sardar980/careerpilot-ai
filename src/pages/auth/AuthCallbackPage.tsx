import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { EmailOtpType } from '@supabase/supabase-js';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import {
  getSafeNextPath,
  mapAuthErrorMessage,
  parseAuthUrlParams,
} from '@/lib/authHelpers';
import { BrandMark, BrandFooterStamp } from '@/components/ui/BrandMark';

type CallbackStatus = 'verifying' | 'success' | 'error';

const VALID_OTP_TYPES = new Set<string>(['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email']);

export function AuthCallbackPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyEmailTokenHash, exchangeAuthCode } = useAuth();
  const ranRef = useRef(false);

  const [status, setStatus] = useState<CallbackStatus>('verifying');
  const [headline, setHeadline] = useState('Verifying your secure link…');
  const [detail, setDetail] = useState('Validating your credentials directly with Supabase Auth.');
  const [isRecoveryError, setIsRecoveryError] = useState(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    async function processCallback() {
      const parsed = parseAuthUrlParams(location.search, location.hash);
      const isRecoveryFlow = parsed.type === 'recovery' || parsed.flow === 'recovery';
      const isEmailChangeFlow = parsed.type === 'email_change' || parsed.flow === 'email_change';

      // 1. Handle explicit Supabase error params in query or hash
      if (parsed.error || parsed.errorCode || parsed.errorDescription) {
        setIsRecoveryError(isRecoveryFlow);
        setStatus('error');
        setHeadline(isRecoveryFlow ? 'Password Reset Link Expired or Invalid' : 'Verification Link Expired or Invalid');
        setDetail(
          mapAuthErrorMessage(
            parsed.errorDescription || parsed.error || 'Invalid link',
            parsed.errorCode || undefined
          )
        );
        return;
      }

      if (!supabase) {
        setStatus('error');
        setHeadline('Cloud Authentication Unavailable');
        setDetail('Supabase credentials are not configured on this deployment.');
        return;
      }

      // 2. Cross-device token_hash verification (from custom branded templates)
      if (parsed.tokenHash && parsed.type && VALID_OTP_TYPES.has(parsed.type)) {
        const res = await verifyEmailTokenHash(parsed.tokenHash, parsed.type as EmailOtpType);
        if (res.error) {
          setIsRecoveryError(isRecoveryFlow);
          setStatus('error');
          setHeadline(isRecoveryFlow ? 'Recovery Link Could Not Be Verified' : 'Email Link Could Not Be Verified');
          setDetail(res.error);
          return;
        }
      }
      // 3. PKCE ?code=... exchange
      else if (parsed.code) {
        const res = await exchangeAuthCode(parsed.code);
        if (res.error) {
          setIsRecoveryError(isRecoveryFlow);
          setStatus('error');
          setHeadline('Authentication Code Expired or Invalid');
          setDetail(res.error);
          return;
        }
      }
      // 4. Implicit #access_token=...&refresh_token=... fragment
      else if (parsed.accessToken && parsed.refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: parsed.accessToken,
          refresh_token: parsed.refreshToken,
        });
        if (error) {
          setIsRecoveryError(isRecoveryFlow);
          setStatus('error');
          setHeadline('Session Could Not Be Verified');
          setDetail(mapAuthErrorMessage(error.message, error.code));
          return;
        }
      }

      // 5. Verify actual server-backed session state (never trust URL params blindly)
      const { data: sessData } = await supabase.auth.getSession();
      const activeSession = sessData.session;

      if (isRecoveryFlow) {
        if (!activeSession) {
          setIsRecoveryError(true);
          setStatus('error');
          setHeadline('Recovery Session Not Found');
          setDetail('Your password recovery link appears invalid, expired, or already used. Please request a fresh recovery email.');
          return;
        }
        setStatus('success');
        setHeadline('Recovery Link Verified');
        setDetail('Redirecting you to securely set your new password…');
        setTimeout(() => navigate('/auth/reset-password?verified=recovery', { replace: true }), 800);
        return;
      }

      if (isEmailChangeFlow) {
        setStatus('success');
        setHeadline('Email Address Updated');
        setDetail('Your new email address has been confirmed with Supabase Auth.');
        const target = activeSession ? '/app/settings?email_updated=1' : '/auth/login?email_updated=1';
        setTimeout(() => navigate(target, { replace: true }), 1200);
        return;
      }

      // Signup confirmation or OAuth callback
      if (activeSession?.user) {
        setStatus('success');
        setHeadline('Email Confirmed & Account Active');
        setDetail('Your account has been verified by Supabase. Launching your CareerPilot AI dashboard…');
        const next = getSafeNextPath(parsed.next, '/app/dashboard');
        setTimeout(() => navigate(next, { replace: true }), 1000);
        return;
      }

      // If no session and no verification tokens were present, reject malformed direct visit
      if (!parsed.code && !parsed.tokenHash && !parsed.accessToken) {
        setStatus('error');
        setHeadline('Incomplete Verification Link');
        setDetail('This callback link is missing required verification tokens. Please open the full link directly from your Gmail message or request a new email.');
        return;
      }

      // Token verified without auto-session (e.g., cross-browser confirmation)
      setStatus('success');
      setHeadline('Email Verified Successfully');
      setDetail('Your email is now verified. Sign in with your email and password to open your dashboard.');
      setTimeout(() => navigate('/auth/login?verified=1', { replace: true }), 1200);
    }

    processCallback();
  }, [location.hash, location.search, navigate, verifyEmailTokenHash, exchangeAuthCode]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#081020]">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <Link to="/">
              <BrandMark />
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0F1B33]">
            {status === 'verifying' && (
              <div className="space-y-4">
                <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-500" />
                <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">{headline}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">{detail}</p>
              </div>
            )}

            {status === 'success' && (
              <div className="space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">{headline}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">{detail}</p>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">{headline}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">{detail}</p>
                <div className="flex flex-col gap-2.5 pt-2">
                  {isRecoveryError ? (
                    <Link
                      to="/auth/forgot-password"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                    >
                      <RefreshCw className="h-4 w-4" /> Request New Password Reset Link
                    </Link>
                  ) : (
                    <Link
                      to="/auth/signup"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                    >
                      <RefreshCw className="h-4 w-4" /> Request Fresh Verification Email
                    </Link>
                  )}
                  <Link
                    to="/auth/login"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Go to Sign In <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
          <BrandFooterStamp />
        </div>
      </div>
    </div>
  );
}
