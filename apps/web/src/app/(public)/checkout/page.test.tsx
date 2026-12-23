import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
const auth = vi.hoisted(() => ({ isAuthenticated: false }));

vi.mock('@/lib/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-client')>();
  return { ...actual, apiClient: api };
});

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (state: { isAuthenticated: boolean }) => unknown) => selector(auth),
}));

import { ApiClientError } from '@/lib/api-client';
import { isPaypalApproveUrl } from '@/features/billing/hooks/use-web-passes';

import { getPassPrice } from './pass-price';
import CheckoutPage from './page';

function withQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

async function renderCheckout(params: Record<string, string>) {
  const ui = await CheckoutPage({ searchParams: Promise.resolve(params) });
  return render(withQuery(ui));
}

/** The pay button once availability has loaded (it renders disabled while loading). */
async function enabledButton(name: string) {
  return waitFor(() => {
    const button = screen.getByRole('button', { name });
    expect(button).toBeEnabled();
    return button;
  });
}

function setAvailable(available: boolean) {
  api.get.mockResolvedValue({ success: true, data: { available } });
}

beforeEach(() => {
  api.get.mockReset();
  api.post.mockReset();
  auth.isAuthenticated = false;
});

describe('website pass checkout', () => {
  it('prices passes at the App Store price', () => {
    expect(getPassPrice('edu', 'monthly')).toBe(499);
    expect(getPassPrice('pro', 'annual')).toBe(19990);
  });

  it('shows the order summary for the selected plan and period', async () => {
    setAvailable(false);
    await renderCheckout({ plan: 'pro', period: 'annual' });
    expect(screen.getByText(/Pro — prepaid pass, 365 days/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay ₱19,990' })).toBeInTheDocument();
    expect(screen.getByText(/does not renew/)).toBeInTheDocument();
    expect(screen.getByText(/processed securely by PayPal/)).toBeInTheDocument();
  });

  it('falls back to Edu monthly for unknown parameters', async () => {
    setAvailable(false);
    await renderCheckout({ plan: 'nope', period: 'weekly' });
    expect(screen.getByRole('button', { name: 'Pay ₱499' })).toBeInTheDocument();
  });

  it('does not take payment while the API says checkout is closed, and says why', async () => {
    setAvailable(false);
    await renderCheckout({ plan: 'edu', period: 'monthly' });
    expect(await screen.findByText(/PayPal completes the verification/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay ₱499' })).toBeDisabled();
    expect(api.get).toHaveBeenCalledWith('/web-passes/availability');
  });

  it('treats an unreachable availability check as closed', async () => {
    api.get.mockRejectedValue(new ApiClientError('down', 502));
    await renderCheckout({ plan: 'edu', period: 'monthly' });
    // The availability query retries once before giving up.
    expect(await screen.findByText(/PayPal completes the verification/, {}, { timeout: 4000 })).toBeInTheDocument();
  });

  it('sends a signed-out buyer to sign in and back to this checkout', async () => {
    setAvailable(true);
    await renderCheckout({ plan: 'pro', period: 'monthly' });
    const link = await screen.findByRole('link', { name: 'Sign in to pay ₱1,990' });
    expect(link).toHaveAttribute('href', `/login?from=${encodeURIComponent('/checkout?plan=pro&period=monthly')}`);
    expect(screen.getByRole('link', { name: 'create a free account' })).toHaveAttribute(
      'href',
      `/register?from=${encodeURIComponent('/checkout?plan=pro&period=monthly')}`,
    );
  });

  it('starts a PayPal order for a signed-in buyer and leaves for PayPal', async () => {
    setAvailable(true);
    auth.isAuthenticated = true;
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    api.post.mockResolvedValue({
      success: true,
      data: { orderId: '5O190127TN364715T', approveUrl: 'https://www.paypal.com/checkoutnow?token=5O190127TN364715T' },
    });

    await renderCheckout({ plan: 'edu', period: 'annual' });
    fireEvent.click(await enabledButton('Pay ₱4,990'));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://www.paypal.com/checkoutnow?token=5O190127TN364715T'));
    expect(api.post).toHaveBeenCalledWith('/web-passes/orders', { plan: 'edu', period: 'annual' });
    vi.unstubAllGlobals();
  });

  it('refuses to redirect anywhere but PayPal', () => {
    expect(isPaypalApproveUrl('https://www.sandbox.paypal.com/checkoutnow?token=X')).toBe(true);
    expect(isPaypalApproveUrl('https://evil.example/paypal.com')).toBe(false);
    expect(isPaypalApproveUrl('https://paypal.com.evil.example/')).toBe(false);
    expect(isPaypalApproveUrl('http://www.paypal.com/')).toBe(false);
  });

  it('explains when the account already has a paid plan', async () => {
    setAvailable(true);
    auth.isAuthenticated = true;
    api.post.mockRejectedValue(
      new ApiClientError('Your account already has an active paid plan.', 409, { code: 'plan_already_active' }),
    );
    await renderCheckout({ plan: 'edu', period: 'monthly' });
    fireEvent.click(await enabledButton('Pay ₱499'));
    expect(await screen.findByRole('alert')).toHaveTextContent('already has an active paid plan');
  });

  it('says nothing was charged when the buyer cancels at PayPal', async () => {
    setAvailable(true);
    await renderCheckout({ plan: 'edu', period: 'monthly', cancelled: '1' });
    expect(screen.getByText(/nothing was charged/)).toBeInTheDocument();
  });

  it('keeps the checkout reachable without signing in, but not the PayPal return', async () => {
    const { isPublicRoute } = await import('@/lib/public-routes');
    expect(isPublicRoute('/checkout')).toBe(true);
    expect(isPublicRoute('/checkout/paypal/return')).toBe(false);
  });
});
