import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { EmailOtpType } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { isGoogleAuthEnabled, supabase } from '@/lib/supabase';
import {
  mapAuthErrorMessage,
  parseAuthUrlParams,
  RESEND_COOLDOWN_SECONDS,
} from '@/lib/authHelpers';
import { BrandMark, BrandFooterStamp } from '@/components/ui/BrandMark';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/[a-z]/, 'Include at least one lowercase letter')
  .regex(/[0-9]/, 'Include at least one number');

const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Enter a valid email address'),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

const resetSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

function useCountdown(initial = 0) {
  const [seconds, setSeconds] = useState(initial);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setInterval(() => {
      setSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  return { seconds, start: (s = RESEND_COOLDOWN_SECONDS) => setSeconds(s) };
}

function PasswordStrengthChecklist({ password }: { password: string }) {
  if (!password) return null;
  const rules = [
    { ok: password.length >= 8, label: '8+ characters' },
    { ok: /[A-Z]/.test(password), label: 'Uppercase' },
    { ok: /[a-z]/.test(password), label: 'Lowercase' },
    { ok: /[0-9]/.test(password), label: 'Number' },
  ];
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {rules.map((r) => (
        <span
          key={r.label}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
            r.ok
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <CheckCircle2 className="h-3 w-3" /> {r.label}
        </span>
      ))}
    </div>
  );
}

function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#081020]">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <Link to="/">
              <BrandMark />
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-[#0F1B33]">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{subtitle}</p>
            </div>
            {children}
          </div>
          <BrandFooterStamp />
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signIn, signInWithGoogle, resendVerificationEmail, isCloudConfigured, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const verifiedParam = params.get('verified') === '1';
  const resetParam = params.get('reset') === '1';
  const emailUpdatedParam = params.get('email_updated') === '1';
  const prefillEmail = params.get('email') || '';

  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const cooldown = useCountdown(0);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: prefillEmail, password: '' },
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setServerError(null);
    const { error } = await signIn(values);
    if (error) {
      setServerError(error);
      return;
    }
    toast.success('Welcome back to CareerPilot AI');
    navigate('/app/dashboard', { replace: true });
  };

  const handleResend = async () => {
    if (cooldown.seconds > 0) return;
    const email = getValues('email')?.trim();
    if (!email) {
      setServerError('Enter your email address above first, then click Resend Verification Email.');
      return;
    }
    setResending(true);
    const { error, rateLimited } = await resendVerificationEmail(email);
    setResending(false);
    if (error) {
      setServerError(error);
      if (rateLimited) cooldown.start(RESEND_COOLDOWN_SECONDS);
    } else {
      cooldown.start(RESEND_COOLDOWN_SECONDS);
      toast.success(`Verification email requested for ${email}. Check Gmail Inbox and Spam.`);
    }
  };

  const handleGoogle = async () => {
    const { error } = await signInWithGoogle();
    if (error) toast.error(error);
  };

  return (
    <AuthLayout title="Sign in to CareerPilot AI" subtitle="Access your private resumes, live job matches, and application tracker.">
      {verifiedParam && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-xs text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your email has been verified by Supabase Auth. Sign in with your email and password below.</span>
        </div>
      )}

      {resetParam && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-xs text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your password was reset successfully. Sign in using your new password.</span>
        </div>
      )}

      {emailUpdatedParam && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-xs text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your email address update was confirmed. Sign in with your updated email.</span>
        </div>
      )}

      {!isCloudConfigured && (
        <div className="mb-4 rounded-xl bg-amber-50 p-3.5 text-xs text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-800">
          Supabase environment variables are not configured on this instance. Configure <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> or use Local Demo Mode below.
        </div>
      )}

      {serverError && (
        <div className="mb-4 rounded-xl bg-rose-50 p-3.5 text-xs text-rose-800 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-2">
              <p>{serverError}</p>
              {serverError.toLowerCase().includes('verified') && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending || cooldown.seconds > 0}
                  className="inline-flex items-center gap-1.5 font-semibold text-rose-900 underline disabled:opacity-50 dark:text-rose-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {cooldown.seconds > 0 ? `Resend available in ${cooldown.seconds}s` : 'Resend Verification Email'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            placeholder="you@gmail.com"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <Link to="/auth/forgot-password" className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400">
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              {...register('password')}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B162C]"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#152546] disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign In <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {isCloudConfigured && isGoogleAuthEnabled && (
        <div className="mt-4">
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-slate-500 dark:bg-[#0F1B33]">or continue with</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleGoogle}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B162C] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Continue with Google
          </button>
        </div>
      )}

      <div className="mt-5 border-t border-slate-200 pt-4 space-y-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            enterDemoMode();
            toast.info('Local Demo Mode active (browser storage only)');
            navigate('/app/dashboard');
          }}
          className="w-full rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/10 dark:text-emerald-300"
        >
          Explore Local Demo Mode (No Account Required)
        </button>
        <p className="text-center text-xs text-slate-600 dark:text-slate-400">
          New to CareerPilot AI?{' '}
          <Link to="/auth/signup" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export function SignUpPage() {
  const { signUp, resendVerificationEmail, signInWithGoogle, isCloudConfigured } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [duplicateEmail, setDuplicateEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);
  const cooldown = useCountdown(0);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
  });

  const watchedPassword = watch('password', '');

  const onSubmit = async (values: z.infer<typeof signUpSchema>) => {
    setServerError(null);
    setDuplicateEmail(null);
    setResendFeedback(null);

    const result = await signUp({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });

    if (result.status === 'error') {
      setServerError(result.error || 'Could not create account');
      return;
    }

    if (result.status === 'already_registered') {
      setDuplicateEmail(values.email.trim().toLowerCase());
      return;
    }

    if (result.status === 'verification_sent') {
      setPendingEmail(values.email.trim().toLowerCase());
      cooldown.start(RESEND_COOLDOWN_SECONDS);
      toast.success('Verification email requested! Check your Gmail inbox.');
      return;
    }

    toast.success('Account created and signed in!');
    navigate('/app/dashboard', { replace: true });
  };

  if (duplicateEmail) {
    return (
      <AuthLayout title="Account already exists" subtitle="This email address is already registered on CareerPilot AI.">
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">{duplicateEmail} is already registered and confirmed.</p>
              <p className="mt-1">
                For account security, Supabase does not send a duplicate confirmation email for already-confirmed accounts. Sign in with your existing password or request a password reset link.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              to={`/auth/login?email=${encodeURIComponent(duplicateEmail)}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162749] dark:bg-emerald-600"
            >
              Sign In with {duplicateEmail} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to={`/auth/forgot-password?email=${encodeURIComponent(duplicateEmail)}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <KeyRound className="h-4 w-4" /> Forgot Password? Reset via Gmail
            </Link>
            <button
              type="button"
              onClick={() => setDuplicateEmail(null)}
              className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Use a different email address
            </button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (pendingEmail) {
    return (
      <AuthLayout title="Check your email to confirm" subtitle="Verification must be completed via the link in your inbox before signing in.">
        <div className="space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Mail className="h-6 w-6" />
          </div>
          <p className="text-center text-sm text-slate-600 dark:text-slate-300">
            A confirmation request has been submitted to Supabase Auth for{' '}
            <strong className="text-slate-900 dark:text-white">{pendingEmail}</strong>.
          </p>
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5 dark:bg-[#0B162C] dark:text-slate-300">
            <p className="font-semibold text-slate-800 dark:text-slate-100">Do not see it in Gmail?</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Check <strong>Spam</strong>, <strong>Promotions</strong>, or <strong>All Mail</strong> in Gmail.</li>
              <li>Verify the email spelling above—if mistyped, click &ldquo;Wrong email?&rdquo; below.</li>
              <li>If Custom SMTP (Resend) is not yet enabled in Supabase Dashboard, built-in mail only delivers to organization team members (2 emails/hr).</li>
            </ul>
          </div>

          {resendFeedback && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
              {resendFeedback}
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              disabled={resending || cooldown.seconds > 0}
              onClick={async () => {
                setResending(true);
                setResendFeedback(null);
                const { error } = await resendVerificationEmail(pendingEmail);
                setResending(false);
                if (error) {
                  setResendFeedback(error);
                } else {
                  cooldown.start(RESEND_COOLDOWN_SECONDS);
                  toast.success(`Verification email resent to ${pendingEmail}`);
                }
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {resending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : cooldown.seconds > 0 ? (
                <Clock className="h-4 w-4" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {cooldown.seconds > 0
                ? `Resend Verification Email (${cooldown.seconds}s)`
                : 'Resend Verification Email'}
            </button>

            <Link
              to={`/auth/login?email=${encodeURIComponent(pendingEmail)}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162749] dark:bg-emerald-600"
            >
              Go to Sign In <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setPendingEmail(null);
                setResendFeedback(null);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Wrong email? Edit and sign up again
            </button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your CareerPilot AI account" subtitle="Your profile, CVs, and applications stay private and synced in Supabase.">
      {serverError && (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3.5 text-xs text-rose-800 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Full Name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            {...register('fullName')}
            placeholder="Sardar Mobeen"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>}
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Email Address
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            placeholder="you@gmail.com"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="signup-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('password')}
              placeholder="Min 8 chars, uppercase, lowercase, number"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B162C]"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <PasswordStrengthChecklist password={watchedPassword} />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="signup-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Confirm Password
          </label>
          <input
            id="signup-confirm"
            type={showPw ? 'text' : 'password'}
            autoComplete="new-password"
            {...register('confirmPassword')}
            placeholder="Re-enter your password"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          {errors.confirmPassword && <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Create Account
        </button>
      </form>

      {isCloudConfigured && isGoogleAuthEnabled && (
        <div className="mt-4">
          <button
            type="button"
            onClick={async () => {
              const { error } = await signInWithGoogle();
              if (error) toast.error(error);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B162C] dark:text-slate-200"
          >
            Sign up with Google
          </button>
        </div>
      )}

      <p className="mt-5 text-center text-xs text-slate-600 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/auth/login" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [params] = useSearchParams();
  const prefillEmail = params.get('email') || '';
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const cooldown = useCountdown(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: prefillEmail },
  });

  const onSubmit = async ({ email }: z.infer<typeof forgotSchema>) => {
    setErrorMsg(null);
    const { error, rateLimited } = await sendPasswordReset(email);
    if (error) {
      setErrorMsg(error);
      if (rateLimited) cooldown.start(RESEND_COOLDOWN_SECONDS);
      return;
    }
    setSentEmail(email.trim().toLowerCase());
    cooldown.start(RESEND_COOLDOWN_SECONDS);
    toast.success('Password recovery email requested');
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your registered email and Supabase will send a secure recovery link.">
      {sentEmail ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Mail className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            If an account exists for <strong className="text-slate-900 dark:text-white">{sentEmail}</strong>, a password recovery email has been queued. Open the link in Gmail to set a new password.
          </p>
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 p-3 text-left text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          <button
            type="button"
            disabled={resending || cooldown.seconds > 0}
            onClick={async () => {
              setResending(true);
              setErrorMsg(null);
              const { error } = await sendPasswordReset(sentEmail);
              setResending(false);
              if (error) setErrorMsg(error);
              else {
                cooldown.start(RESEND_COOLDOWN_SECONDS);
                toast.success('Recovery email resent');
              }
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
          >
            {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {cooldown.seconds > 0 ? `Resend in ${cooldown.seconds}s` : 'Resend Recovery Email'}
          </button>
          <Link
            to="/auth/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-semibold text-white dark:bg-emerald-600"
          >
            Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Registered Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              placeholder="you@gmail.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B162C]"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting || cooldown.seconds > 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#162749] disabled:opacity-60 dark:bg-emerald-600"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {cooldown.seconds > 0 ? `Wait ${cooldown.seconds}s` : 'Send Password Recovery Email'}
          </button>
          <p className="text-center text-xs text-slate-500">
            <Link to="/auth/login" className="font-semibold text-emerald-600 hover:underline">
              Return to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const {
    session,
    loading: authLoading,
    isPasswordRecovery,
    updatePassword,
    verifyEmailTokenHash,
    exchangeAuthCode,
    signOut,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [checkingLink, setCheckingLink] = useState(true);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [hasValidRecoverySession, setHasValidRecoverySession] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const watchedPassword = watch('password', '');

  useEffect(() => {
    let active = true;

    async function validateRecoveryLink() {
      const parsed = parseAuthUrlParams(location.search, location.hash);

      if (parsed.error || parsed.errorCode || parsed.errorDescription) {
        if (!active) return;
        setLinkError(
          mapAuthErrorMessage(
            parsed.errorDescription || parsed.error || 'Recovery link invalid',
            parsed.errorCode || undefined
          )
        );
        setCheckingLink(false);
        return;
      }

      if (supabase) {
        if (parsed.tokenHash && parsed.type === 'recovery') {
          const res = await verifyEmailTokenHash(parsed.tokenHash, 'recovery' as EmailOtpType);
          if (!active) return;
          if (res.error) {
            setLinkError(res.error);
            setCheckingLink(false);
            return;
          }
        } else if (parsed.code) {
          const res = await exchangeAuthCode(parsed.code);
          if (!active) return;
          if (res.error) {
            setLinkError(res.error);
            setCheckingLink(false);
            return;
          }
        } else if (parsed.accessToken && parsed.refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: parsed.accessToken,
            refresh_token: parsed.refreshToken,
          });
          if (!active) return;
          if (error) {
            setLinkError(mapAuthErrorMessage(error.message, error.code));
            setCheckingLink(false);
            return;
          }
        }

        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session || isPasswordRecovery) {
          setHasValidRecoverySession(true);
        } else {
          setLinkError(
            'This password reset link is missing, expired, or has already been used. Request a new password recovery email below.'
          );
        }
      } else {
        setLinkError('Supabase cloud authentication is not configured.');
      }

      if (active) setCheckingLink(false);
    }

    if (!authLoading) {
      validateRecoveryLink();
    }

    return () => {
      active = false;
    };
  }, [authLoading, exchangeAuthCode, isPasswordRecovery, location.hash, location.search, session, verifyEmailTokenHash]);

  const onSubmit = async ({ password }: z.infer<typeof resetSchema>) => {
    setErrorMsg(null);
    const { error } = await updatePassword(password);
    if (error) {
      setErrorMsg(error);
      return;
    }
    // Sign out the temporary recovery session so the user signs in cleanly with their brand-new password
    await signOut();
    setResetDone(true);
    toast.success('Password updated! You can now sign in with your new password.');
  };

  if (checkingLink || authLoading) {
    return (
      <AuthLayout title="Verifying recovery link" subtitle="Checking your secure Supabase recovery session…">
        <div className="flex flex-col items-center py-6 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          <p className="text-xs text-slate-500">Validating one-time recovery token…</p>
        </div>
      </AuthLayout>
    );
  }

  if (resetDone) {
    return (
      <AuthLayout title="Password reset successful" subtitle="Your account password has been updated securely.">
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            You can now sign in to CareerPilot AI with your new password.
          </p>
          <button
            type="button"
            onClick={() => navigate('/auth/login?reset=1', { replace: true })}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Continue to Sign In <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (!hasValidRecoverySession || linkError) {
    return (
      <AuthLayout title="Invalid or expired recovery link" subtitle="For your security, password recovery links expire quickly and can only be used once.">
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 p-4 text-xs text-rose-800 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{linkError || 'No active recovery session detected.'}</span>
          </div>
          <Link
            to="/auth/forgot-password"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <RefreshCw className="h-4 w-4" /> Request New Password Reset Email
          </Link>
          <Link
            to="/auth/login"
            className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Back to Sign In
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password to secure your CareerPilot AI account.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        <div>
          <label htmlFor="reset-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            New Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="reset-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('password')}
              placeholder="Min 8 chars, uppercase, lowercase, number"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B162C]"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <PasswordStrengthChecklist password={watchedPassword} />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>
        <div>
          <label htmlFor="reset-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Confirm New Password
          </label>
          <input
            id="reset-confirm"
            type={showPw ? 'text' : 'password'}
            autoComplete="new-password"
            {...register('confirmPassword')}
            placeholder="Re-enter your new password"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          {errors.confirmPassword && <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Update Password
        </button>
      </form>
    </AuthLayout>
  );
}
