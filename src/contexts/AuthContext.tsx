import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { EmailOtpType, Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { DEMO_USER_ID } from '@/lib/dataService';
import {
  getAuthCallbackUrl,
  getPasswordResetCallbackUrl,
  isDuplicateSignupUser,
  isRateLimitAuthError,
  mapAuthErrorMessage,
} from '@/lib/authHelpers';

const DEMO_FLAG_KEY = 'careerpilot_ai_demo_active';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
  isDemo: boolean;
  createdAt?: string;
}

export interface SignUpResult {
  status: 'signed_in' | 'verification_sent' | 'already_registered' | 'error';
  error?: string;
  rateLimited?: boolean;
}

export interface ActionResult {
  error?: string;
  rateLimited?: boolean;
  notificationDelivered?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  isCloudConfigured: boolean;
  isDemoMode: boolean;
  isPasswordRecovery: boolean;
  signUp: (params: { fullName: string; email: string; password: string }) => Promise<SignUpResult>;
  signIn: (params: { email: string; password: string }) => Promise<ActionResult>;
  signInWithGoogle: () => Promise<ActionResult>;
  resendVerificationEmail: (email: string) => Promise<ActionResult>;
  sendPasswordReset: (email: string) => Promise<ActionResult>;
  updatePassword: (newPassword: string) => Promise<ActionResult>;
  updateEmail: (newEmail: string) => Promise<ActionResult>;
  verifyEmailTokenHash: (tokenHash: string, type: EmailOtpType) => Promise<ActionResult>;
  exchangeAuthCode: (code: string) => Promise<ActionResult>;
  clearPasswordRecoveryFlag: () => void;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(u: User): AuthUser {
  return {
    id: u.id,
    email: u.email || '',
    fullName: String(u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'User'),
    emailVerified: Boolean(u.email_confirmed_at),
    isDemo: false,
    createdAt: u.created_at,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_FLAG_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const demoUser: AuthUser = {
    id: DEMO_USER_ID,
    email: 'demo@careerpilot.local',
    fullName: 'Alex Morgan (Local Demo)',
    emailVerified: true,
    isDemo: true,
  };

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (!isSupabaseConfigured || !supabase) {
        if (mounted) {
          if (localStorage.getItem(DEMO_FLAG_KEY) === 'true') {
            setUser(demoUser);
            setIsDemoMode(true);
          }
          setLoading(false);
        }
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      if (data.session?.user) {
        localStorage.removeItem(DEMO_FLAG_KEY);
        setIsDemoMode(false);
        setSession(data.session);
        setUser(mapSupabaseUser(data.session.user));
      } else if (localStorage.getItem(DEMO_FLAG_KEY) === 'true') {
        setIsDemoMode(true);
        setUser(demoUser);
      }
      setLoading(false);
    }

    init();

    if (!supabase) return;

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (nextSession?.user) {
        localStorage.removeItem(DEMO_FLAG_KEY);
        setIsDemoMode(false);
        setSession(nextSession);
        setUser(mapSupabaseUser(nextSession.user));
      } else {
        setSession(null);
        setIsPasswordRecovery(false);
        if (localStorage.getItem(DEMO_FLAG_KEY) === 'true') {
          setIsDemoMode(true);
          setUser(demoUser);
        } else {
          setUser(null);
        }
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signUp = useCallback(
    async ({ fullName, email, password }: { fullName: string; email: string; password: string }): Promise<SignUpResult> => {
      if (!supabase) {
        return {
          status: 'error',
          error:
            'Supabase cloud auth is not configured in this environment. Configure VITE_SUPABASE_URL or use Local Demo Mode.',
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: getAuthCallbackUrl('/app/dashboard', { flow: 'signup' }),
          data: { full_name: fullName.trim() },
        },
      });

      if (error) {
        return {
          status: 'error',
          error: mapAuthErrorMessage(error.message, error.code),
          rateLimited: isRateLimitAuthError(error.message, error.code),
        };
      }

      // CRITICAL: Detect Supabase's duplicate confirmed account anti-enumeration response.
      // When an email is already registered & confirmed, Supabase sends NO email and returns identities: [].
      if (isDuplicateSignupUser(data.user)) {
        return {
          status: 'already_registered',
          error:
            'An account with this email is already registered. No new confirmation email was sent—please sign in or use Forgot Password to reset your password.',
        };
      }

      localStorage.removeItem(DEMO_FLAG_KEY);
      setIsDemoMode(false);

      if (data.session) {
        return { status: 'signed_in' };
      }

      return { status: 'verification_sent' };
    },
    []
  );

  const signIn = useCallback(async ({ email, password }: { email: string; password: string }): Promise<ActionResult> => {
    if (!supabase) {
      return { error: 'Supabase cloud auth is not configured. Please add VITE_SUPABASE_URL or use Local Demo Mode.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      return {
        error: mapAuthErrorMessage(error.message, error.code),
        rateLimited: isRateLimitAuthError(error.message, error.code),
      };
    }
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    return {};
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<ActionResult> => {
    if (!supabase) {
      return { error: 'Supabase cloud auth is not configured.' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: getAuthCallbackUrl('/app/dashboard', { flow: 'oauth' }) },
    });
    if (error) return { error: mapAuthErrorMessage(error.message, error.code) };
    return {};
  }, []);

  const resendVerificationEmail = useCallback(async (email: string): Promise<ActionResult> => {
    if (!supabase) return { error: 'Supabase cloud auth is not configured.' };
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: getAuthCallbackUrl('/app/dashboard', { flow: 'signup' }) },
    });
    if (error) {
      return {
        error: mapAuthErrorMessage(error.message, error.code),
        rateLimited: isRateLimitAuthError(error.message, error.code),
      };
    }
    return {};
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<ActionResult> => {
    if (!supabase) return { error: 'Supabase cloud auth is not configured.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: getPasswordResetCallbackUrl(),
    });
    if (error) {
      return {
        error: mapAuthErrorMessage(error.message, error.code),
        rateLimited: isRateLimitAuthError(error.message, error.code),
      };
    }
    return {};
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<ActionResult> => {
    if (!supabase) return { error: 'Password updates require a real Supabase cloud account.' };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { error: mapAuthErrorMessage(error.message, error.code) };
    }
    setIsPasswordRecovery(false);

    // Best-effort server-side password-changed security notification when Resend is configured
    let notificationDelivered = false;
    try {
      const { data: sessData } = await supabase.auth.getSession();
      const accessToken = sessData.session?.access_token;
      if (accessToken) {
        const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
        const res = await fetch(`${apiBase}/api/auth/password-changed`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.ok) {
          const json = (await res.json().catch(() => ({}))) as { delivered?: boolean };
          notificationDelivered = Boolean(json.delivered);
        }
      }
    } catch {
      // Non-blocking notification failure never blocks password update
    }

    return { notificationDelivered };
  }, []);

  const updateEmail = useCallback(async (newEmail: string): Promise<ActionResult> => {
    if (!supabase) return { error: 'Email updates require a real Supabase cloud account.' };
    const { error } = await supabase.auth.updateUser(
      { email: newEmail.trim().toLowerCase() },
      { emailRedirectTo: getAuthCallbackUrl('/app/settings?email_updated=1', { flow: 'email_change' }) }
    );
    if (error) {
      return {
        error: mapAuthErrorMessage(error.message, error.code),
        rateLimited: isRateLimitAuthError(error.message, error.code),
      };
    }
    return {};
  }, []);

  const verifyEmailTokenHash = useCallback(async (tokenHash: string, type: EmailOtpType): Promise<ActionResult> => {
    if (!supabase) return { error: 'Supabase cloud auth is not configured.' };
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      return { error: mapAuthErrorMessage(error.message, error.code) };
    }
    if (type === 'recovery') {
      setIsPasswordRecovery(true);
    }
    return {};
  }, []);

  const exchangeAuthCode = useCallback(async (code: string): Promise<ActionResult> => {
    if (!supabase) return { error: 'Supabase cloud auth is not configured.' };
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return { error: mapAuthErrorMessage(error.message, error.code) };
    }
    return {};
  }, []);

  const clearPasswordRecoveryFlag = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    setIsPasswordRecovery(false);
    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
  }, [session]);

  const enterDemoMode = useCallback(() => {
    localStorage.setItem(DEMO_FLAG_KEY, 'true');
    setIsDemoMode(true);
    setUser({
      id: DEMO_USER_ID,
      email: 'demo@careerpilot.local',
      fullName: 'Alex Morgan (Local Demo)',
      emailVerified: true,
      isDemo: true,
    });
  }, []);

  const exitDemoMode = useCallback(() => {
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    if (!session) setUser(null);
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isCloudConfigured: isSupabaseConfigured,
        isDemoMode,
        isPasswordRecovery,
        signUp,
        signIn,
        signInWithGoogle,
        resendVerificationEmail,
        sendPasswordReset,
        updatePassword,
        updateEmail,
        verifyEmailTokenHash,
        exchangeAuthCode,
        clearPasswordRecoveryFlag,
        signOut,
        enterDemoMode,
        exitDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
