import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { DEMO_USER_ID } from '@/lib/dataService';

const DEMO_FLAG_KEY = 'careerpilot_ai_demo_active';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
  isDemo: boolean;
  createdAt?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  isCloudConfigured: boolean;
  isDemoMode: boolean;
  signUp: (params: { fullName: string; email: string; password: string }) => Promise<{ needsVerification: boolean; error?: string }>;
  signIn: (params: { email: string; password: string }) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  resendVerificationEmail: (email: string) => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  updateEmail: (newEmail: string) => Promise<{ error?: string }>;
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

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please verify your credentials or reset your password.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email address is not verified yet. Please check your inbox or click "Resend Verification Email".';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('rate limit')) {
    return 'Too many requests in a short window. Please wait a moment before trying again.';
  }
  return message;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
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

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      if (nextSession?.user) {
        localStorage.removeItem(DEMO_FLAG_KEY);
        setIsDemoMode(false);
        setSession(nextSession);
        setUser(mapSupabaseUser(nextSession.user));
      } else {
        setSession(null);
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

  const signUp = useCallback(async ({ fullName, email, password }: { fullName: string; email: string; password: string }) => {
    if (!supabase) {
      return { needsVerification: false, error: 'Supabase cloud auth is not configured in this environment. Use Local Demo Mode or configure VITE_SUPABASE_URL.' };
    }
    const redirectTo = `${window.location.origin}/auth/login?verified=1`;
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: { full_name: fullName.trim() },
      },
    });
    if (error) return { needsVerification: false, error: mapAuthError(error.message) };
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    return { needsVerification: !data.session };
  }, []);

  const signIn = useCallback(async ({ email, password }: { email: string; password: string }) => {
    if (!supabase) {
      return { error: 'Supabase cloud auth is not configured. Please add VITE_SUPABASE_URL or use Local Demo Mode.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: mapAuthError(error.message) };
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    return {};
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      return { error: 'Supabase cloud auth is not configured.' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/app/dashboard` },
    });
    if (error) return { error: mapAuthError(error.message) };
    return {};
  }, []);

  const resendVerificationEmail = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Supabase cloud auth is not configured.' };
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/login?verified=1` },
    });
    if (error) return { error: mapAuthError(error.message) };
    return {};
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Supabase cloud auth is not configured.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    if (error) return { error: mapAuthError(error.message) };
    return {};
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    if (!supabase) return { error: 'Password updates require a real Supabase cloud account.' };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: mapAuthError(error.message) };
    return {};
  }, []);

  const updateEmail = useCallback(async (newEmail: string) => {
    if (!supabase) return { error: 'Email updates require a real Supabase cloud account.' };
    const { error } = await supabase.auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: `${window.location.origin}/app/settings` }
    );
    if (error) return { error: mapAuthError(error.message) };
    return {};
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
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
        signUp,
        signIn,
        signInWithGoogle,
        resendVerificationEmail,
        sendPasswordReset,
        updatePassword,
        updateEmail,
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
