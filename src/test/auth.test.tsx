import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LoginPage, SignUpPage, ForgotPasswordPage } from '@/pages/auth/AuthPages';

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
              <Route path="/app/dashboard" element={<div>Protected Dashboard Loaded</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Authentication Flows', () => {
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

    await user.click(screen.getByRole('button', { name: /send reset link/i }));
    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
  });
});
