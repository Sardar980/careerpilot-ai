import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LandingPage } from '@/pages/LandingPage';

describe('Responsive UI & Brand Verification', () => {
  it('renders CAREERPILOT AI branding, official creator stamp, and primary calls to action', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <AuthProvider>
            <MemoryRouter>
              <LandingPage />
            </MemoryRouter>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    expect(screen.getAllByText(/CAREERPILOT/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create free cloud account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try local demo mode/i })).toBeInTheDocument();
  });
});
