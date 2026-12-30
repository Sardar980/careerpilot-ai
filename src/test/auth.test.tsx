import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LoginPage, SignUpPage, ForgotPasswordPage, ResetPasswordPage } from '@/pages/auth/AuthPages';
import { AuthCallbackPage } from '@/pages/auth/AuthCallbackPage';
import {
  getSafeNextPath,
  isDuplicateSignupUser,
  isRateLimitAuthError,
  mapAuthErrorMessage,
  parseAuthUrlParams,
} from '@/lib/authHelpers';

function renderWithProviders(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path="/auth/login" element={<LoginPage />} />
              <Route path="/auth/signup" element={<SignUpPage />} />
              <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/app/dashboard" element={<div>Protected Dashboard Loaded</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Auth Helper Diagnostics & Security Guards', () => {
  it('parses PKCE code, token_hash, implicit hash tokens, and error codes safely', () => {
    const tokenLink = parseAuthUrlParams('?token_hash=abc123&type=signup&next=/app/dashboard', '');
    expect(tokenLink.tokenHash).toBe('abc123');
    expect(tokenLink.type).toBe('signup');
    expect(tokenLink.next).toBe('/app/dashboard');

    const errorHash = parseAuthUrlParams('', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
    expect(errorHash.error).toBe('access_denied');
    expect(errorHash.errorCode).toBe('otp_expired');
    expect(errorHash.errorDescription).toContain('expired');
  });

  it('detects Supabase duplicate confirmed signup response (empty identities array)', () => {
    const dupUser = { id: '123', email: 'existing@gmail.com', identities: [] } as unknown as User;
    const freshUser = { id: '456', email: 'new@gmail.com', identities: [{ id: 'id-1' }] } as unknown as User;
    expect(isDuplicateSignupUser(dupUser)).toBe(true);
    expect(isDuplicateSignupUser(freshUser)).toBe(false);
    expect(isDuplicateSignupUser(null)).toBe(false);
  });

  it('maps Supabase SMTP, rate-limit, expired-link, and PKCE errors to clear user guidance', () => {
    expect(mapAuthErrorMessage('email_address_not_authorized')).toMatch(/custom smtp/i);
    expect(isRateLimitAuthError('over_email_send_rate_limit')).toBe(true);
    expect(mapAuthErrorMessage('Email link expired', 'otp_expired')).toMatch(/expired or was already used/i);
    expect(mapAuthErrorMessage('both auth code and code verifier should be non-empty')).toMatch(/different browser/i);
  });

  it('prevents open redirects in next query parameter', () => {
    expect(getSafeNextPath('/app/resumes')).toBe('/app/resumes');
    expect(getSafeNextPath('https://evil.example.com')).toBe('/app/dashboard');
    expect(getSafeNextPath('//evil.example.com')).toBe('/app/dashboard');
  });
});

describe('Authentication UI Flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('validates login form inputs and shows helpful errors', async () => {
    const user = userEvent.setup();
    renderWithProviders('/auth/login');

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password must be at least 6 characters/i)).toBeInTheDocument();
  });

  it('enforces strong password rules and matching confirmation on signup', async () => {
    const user = userEvent.setup();
    renderWithProviders('/auth/signup');

    await user.type(screen.getByLabelText(/full name/i), 'Sardar Mobeen');
    await user.type(screen.getByLabelText(/email address/i), 'test@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'weak');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('allows entering explicit Local Demo Mode and navigating to dashboard', async () => {
    const user = userEvent.setup();
    renderWithProviders('/auth/login');

    await user.click(screen.getByRole('button', { name: /explore local demo mode/i }));
    await waitFor(() => {
      expect(screen.getByText('Protected Dashboard Loaded')).toBeInTheDocument();
    });
    expect(localStorage.getItem('careerpilot_ai_demo_active')).toBe('true');
  });

  it('validates forgot password email input', async () => {
    const user = userEvent.setup();
    renderWithProviders('/auth/forgot-password');

    await user.click(screen.getByRole('button', { name: /send password recovery email/i }));
    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
  });

  it('safely handles expired recovery link errors on /auth/callback', async () => {
    renderWithProviders('/auth/callback?flow=recovery&error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');

    expect(await screen.findByText(/password reset link expired or invalid/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /request new password reset link/i })).toBeInTheDocument();
  });

  it('blocks /auth/reset-password when visited without a valid recovery session', async () => {
    renderWithProviders('/auth/reset-password');

    expect(await screen.findByText(/invalid or expired recovery link/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /request new password reset email/i })).toBeInTheDocument();
  });
});
