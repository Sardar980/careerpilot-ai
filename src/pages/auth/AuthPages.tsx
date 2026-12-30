import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { isGoogleAuthEnabled } from '@/lib/supabase';
import { BrandMark, BrandFooterStamp } from '@/components/ui/BrandMark';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signUpSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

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

  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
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
    const email = getValues('email');
    if (!email) {
      setServerError('Enter your email address above first, then click Resend Verification.');
      return;
    }
    setResending(true);
    const { error } = await resendVerificationEmail(email);
    setResending(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Verification email sent. Check your inbox and spam folder.');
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
          <span>Your email verification link was confirmed. Sign in with your credentials below.</span>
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
                  disabled={resending}
                  className="inline-flex items-center gap-1.5 font-semibold text-rose-900 underline dark:text-rose-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                  Resend Verification Email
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
            placeholder="you@domain.com"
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
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
  });

  const onSubmit = async (values: z.infer<typeof signUpSchema>) => {
    setServerError(null);
    const { needsVerification, error } = await signUp({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(error);
      return;
    }
    if (needsVerification) {
      setPendingEmail(values.email);
      toast.success('Account created! Please verify your email address.');
    } else {
      toast.success('Account created and signed in!');
      navigate('/app/dashboard', { replace: true });
    }
  };

  if (pendingEmail) {
    return (
      <AuthLayout title="Verify your email address" subtitle="One quick security step before accessing your cloud workspace.">
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Mail className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            We sent a verification link to <strong className="text-slate-900 dark:text-white">{pendingEmail}</strong>. Click the link in your inbox, then sign in to access your persistent cloud account.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              disabled={resending}
              onClick={async () => {
                setResending(true);
                const { error } = await resendVerificationEmail(pendingEmail);
                setResending(false);
                if (error) toast.error(error);
                else toast.success('Verification email resent!');
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
              Resend Verification Email
            </button>
            <Link
              to="/auth/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162749] dark:bg-emerald-600"
            >
              Go to Sign In <ArrowRight className="h-4 w-4" />
            </Link>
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
            placeholder="you@domain.com"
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
              placeholder="Min 8 chars, 1 uppercase, 1 number"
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
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async ({ email }: z.infer<typeof forgotSchema>) => {
    setErrorMsg(null);
    const { error } = await sendPasswordReset(email);
    if (error) {
      setErrorMsg(error);
      return;
    }
    setSent(true);
    toast.success('Password reset instructions sent');
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your account email and we will send a secure recovery link.">
      {sent ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            If an account exists for that email, a password reset link is on its way. Open the link to choose a new password.
          </p>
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
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              {...register('email')}
              placeholder="you@domain.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B162C]"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#162749] disabled:opacity-60 dark:bg-emerald-600"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Link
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
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async ({ password }: z.infer<typeof resetSchema>) => {
    setErrorMsg(null);
    const { error } = await updatePassword(password);
    if (error) {
      setErrorMsg(error);
      return;
    }
    toast.success('Password updated successfully!');
    navigate('/app/dashboard', { replace: true });
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password to secure your CareerPilot AI account.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
        <div>
          <label htmlFor="reset-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            New Password
          </label>
          <input
            id="reset-password"
            type="password"
            {...register('password')}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B162C]"
          />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>
        <div>
          <label htmlFor="reset-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Confirm New Password
          </label>
          <input
            id="reset-confirm"
            type="password"
            {...register('confirmPassword')}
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
