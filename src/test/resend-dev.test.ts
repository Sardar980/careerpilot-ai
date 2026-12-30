import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  buildDevTestEmail,
  getEmailProviderStatus,
  getResendEmailStatus,
  RESEND_ONBOARDING_SENDER,
  sendResendEmail,
} from '../../api/_lib/resendMailer';

describe('Safe Resend Development-Mode Email Integration', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.EMAIL_SENDER_NAME;
    delete process.env.RESEND_DEV_MODE;
    delete process.env.RESEND_DEV_OWNER_EMAIL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('reports unconfigured cleanly when RESEND_API_KEY is absent', async () => {
    const status = getEmailProviderStatus();
    expect(status.mode).toBe('unconfigured');
    expect(status.productionSmtpConfigured).toBe(false);

    const res = await sendResendEmail({
      to: 'owner@gmail.com',
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
      allowDevOnboarding: true,
    });
    expect(res.delivered).toBe(false);
    expect(res.provider).toBe('unconfigured');
  });

  it('blocks arbitrary recipients in development-onboarding mode', async () => {
    process.env.RESEND_API_KEY = 're_test_placeholder';
    process.env.RESEND_DEV_MODE = 'true';
    process.env.RESEND_DEV_OWNER_EMAIL = 'owner@gmail.com';

    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const blocked = await sendResendEmail({
      to: 'random.stranger@gmail.com',
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
      allowDevOnboarding: true,
    });

    expect(blocked.delivered).toBe(false);
    expect(blocked.mode).toBe('development-onboarding');
    expect(blocked.reason).toMatch(/blocks arbitrary recipients/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('blocks onboarding@resend.dev for non-dev-test callers even when owner matches', async () => {
    process.env.RESEND_API_KEY = 're_test_placeholder';
    process.env.RESEND_DEV_OWNER_EMAIL = 'owner@gmail.com';

    const res = await sendResendEmail({
      to: 'owner@gmail.com',
      subject: 'Prod Notification',
      html: '<p>Hi</p>',
      text: 'Hi',
      allowDevOnboarding: false,
    });

    expect(res.delivered).toBe(false);
    expect(res.reason).toMatch(/no verified production sender domain/i);
  });

  it('sends to exact configured owner email with onboarding@resend.dev and verifies event status', async () => {
    process.env.RESEND_API_KEY = 're_test_placeholder';
    process.env.RESEND_DEV_MODE = 'true';
    process.env.RESEND_DEV_OWNER_EMAIL = 'owner@gmail.com';

    const status = getEmailProviderStatus();
    expect(status.mode).toBe('development-onboarding');
    expect(status.devOnboardingActive).toBe(true);
    expect(status.productionSmtpConfigured).toBe(false);

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'email_dev_12345678' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'email_dev_12345678',
            from: `CareerPilot AI <${RESEND_ONBOARDING_SENDER}>`,
            to: ['owner@gmail.com'],
            subject: 'CareerPilot AI — Resend Development Mode Verification Test',
            last_event: 'delivered',
            created_at: '2026-12-30T12:20:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const payload = buildDevTestEmail('owner@gmail.com', 'https://careerpilot-ai-nine-tau.vercel.app');
    const sendRes = await sendResendEmail({
      to: 'owner@gmail.com',
      ...payload,
      allowDevOnboarding: true,
    });

    expect(sendRes.delivered).toBe(true);
    expect(sendRes.mode).toBe('development-onboarding');
    expect(sendRes.from).toBe(`CareerPilot AI <${RESEND_ONBOARDING_SENDER}>`);
    expect(sendRes.messageId).toBe('email_dev_12345678');

    const ev = await getResendEmailStatus(sendRes.messageId!);
    expect(ev.ok).toBe(true);
    expect(ev.lastEvent).toBe('delivered');
  });
});
