import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
const nav = vi.hoisted(() => ({ search: '' }));

vi.mock('@/lib/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-client')>();
  return { ...actual, apiClient: api };
});

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
}));

import { ApiClientError } from '@/lib/api-client';

import PaypalReturnPage from './page';

const ORDER = '5O190127TN364715T';

function renderReturn(search: string) {
  nav.search = search;
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PaypalReturnPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  api.post.mockReset();
});

describe('PayPal return page', () => {
  it('confirms the order once and shows the active pass', async () => {
    api.post.mockResolvedValue({
      success: true,
      data: { status: 'granted', plan: 'pro', period: 'monthly', expiresAt: '2027-01-22T00:00:00.000Z' },
    });
    renderReturn(`?token=${ORDER}&PayerID=ABC`);

    expect(await screen.findByRole('heading', { name: 'Your pass is active' })).toBeInTheDocument();
    expect(screen.getByText(/Pro is now active/)).toBeInTheDocument();
    expect(screen.getByText(/January 22, 2027/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith(`/web-passes/orders/${ORDER}/capture`);
  });

  it('reports a pending payment and checks again on request', async () => {
    api.post.mockResolvedValueOnce({
      success: true,
      data: { status: 'pending', plan: 'edu', period: 'monthly', expiresAt: null },
    });
    renderReturn(`?token=${ORDER}`);

    expect(await screen.findByText(/still clearing it/)).toBeInTheDocument();
    api.post.mockResolvedValueOnce({
      success: true,
      data: { status: 'granted', plan: 'edu', period: 'monthly', expiresAt: '2027-01-22T00:00:00.000Z' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await screen.findByRole('heading', { name: 'Your pass is active' })).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it('says nothing was charged when PayPal declines', async () => {
    api.post.mockRejectedValue(new ApiClientError('PayPal did not complete the payment. Nothing was charged.', 402));
    renderReturn(`?token=${ORDER}`);
    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing was charged');
    expect(screen.getByRole('link', { name: 'Back to checkout' })).toHaveAttribute('href', '/checkout');
  });

  it('offers a retry when PayPal could not be reached', async () => {
    api.post.mockRejectedValue(new ApiClientError('bad gateway', 502));
    renderReturn(`?token=${ORDER}`);
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('does not call the API for a missing or malformed token', async () => {
    renderReturn('?token=../../admin');
    expect(await screen.findByRole('alert')).toHaveTextContent('does not match a payment');
    expect(api.post).not.toHaveBeenCalled();
  });
});
