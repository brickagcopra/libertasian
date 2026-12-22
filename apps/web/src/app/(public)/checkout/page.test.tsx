import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { getPassPrice } from './pass-price';
import CheckoutPage from './page';

async function renderCheckout(params: Record<string, string>) {
  const ui = await CheckoutPage({ searchParams: Promise.resolve(params) });
  return render(ui);
}

describe('website pass checkout', () => {
  it('prices passes at the App Store price', () => {
    expect(getPassPrice('edu', 'monthly')).toBe(499);
    expect(getPassPrice('pro', 'annual')).toBe(19990);
  });

  it('shows the order summary for the selected plan and period', async () => {
    await renderCheckout({ plan: 'pro', period: 'annual' });
    expect(screen.getByText(/Pro — prepaid pass, 365 days/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay ₱19,990' })).toBeInTheDocument();
    expect(screen.getByText(/does not renew/)).toBeInTheDocument();
    expect(screen.getByText(/processed securely by HitPay/)).toBeInTheDocument();
  });

  it('falls back to Edu monthly for unknown parameters', async () => {
    await renderCheckout({ plan: 'nope', period: 'weekly' });
    expect(screen.getByRole('button', { name: 'Pay ₱499' })).toBeInTheDocument();
  });

  it('does not take payment while the checkout is closed, and says why', async () => {
    await renderCheckout({ plan: 'edu', period: 'monthly' });
    expect(screen.getByRole('button', { name: 'Pay ₱499' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('HitPay completes the verification');
  });

  it('keeps the checkout reachable without signing in', async () => {
    const { isPublicRoute } = await import('@/lib/public-routes');
    expect(isPublicRoute('/checkout')).toBe(true);
  });
});
