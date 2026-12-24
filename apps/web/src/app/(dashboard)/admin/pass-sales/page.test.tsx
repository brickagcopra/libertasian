import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), delete: vi.fn() }));
vi.mock('@/lib/api-client', () => ({
  apiClient: api,
  ApiClientError: class ApiClientError extends Error {},
}));
vi.mock('@/components/layout/permission-gate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { ApiClientError } from '@/lib/api-client';
import PassSalesPage from './page';

const SALE = {
  id: 'pay-1',
  // January 2, 1:00 AM in Manila.
  soldAt: '2026-01-01T17:00:00Z',
  description: 'LIBERTASIAN Pro prepaid pass, 30 days',
  amount: 199000,
  currency: 'PHP',
  status: 'paid',
  moneyReceived: true,
  buyerName: 'Ana Cruz',
  buyerEmail: 'ana@example.com',
  accountName: 'Cruz Law',
  paypalOrderId: 'ORDER1',
  paypalCaptureId: 'CAP1',
  refundedAmount: null,
  refundedAt: null,
  refundReason: null,
  isTest: false,
  invoiceNumber: null,
  invoiceDate: null,
};

const page = (data: unknown[], nextCursor: string | null = null) => ({
  success: true,
  data,
  meta: { nextCursor, counts: { toInvoice: data.length, unfinished: 0 } },
});

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <PassSalesPage />
    </QueryClientProvider>,
  );
}

describe('PassSalesPage', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('shows what is needed to write the invoice, on the Manila date', async () => {
    api.get.mockResolvedValue(page([SALE]));
    renderPage();
    expect(await screen.findByText('Ana Cruz')).toBeTruthy();
    expect(screen.getByText('₱1,990')).toBeTruthy();
    expect(screen.getByText(/Sold January 2, 2026/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Needs invoice (1)' })).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/admin/web-passes/sales', { params: { view: 'to_invoice' } });
  });

  it('records an invoice and reloads the list', async () => {
    api.get.mockResolvedValueOnce(page([SALE])).mockResolvedValue(page([]));
    api.put.mockResolvedValue({ success: true });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Record invoice' }));
    fireEvent.change(screen.getByLabelText('Invoice number'), { target: { value: ' 0001 ' } });
    fireEvent.change(screen.getByLabelText('Invoice date'), { target: { value: '2026-01-02' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith('/admin/web-passes/sales/pay-1/invoice', {
        invoiceNumber: '0001',
        invoiceDate: '2026-01-02',
      }),
    );
    expect(await screen.findByText('Every sale has an invoice recorded.')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the dialog open and says why when the number is refused', async () => {
    api.get.mockResolvedValue(page([SALE]));
    api.put.mockRejectedValue(
      new (ApiClientError as unknown as new (m: string) => Error)('Invoice 1 is already recorded for another sale.'),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Record invoice' }));
    fireEvent.change(screen.getByLabelText('Invoice number'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Invoice 1 is already recorded for another sale.')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('removes an invoice recorded by mistake', async () => {
    api.get.mockResolvedValue(page([{ ...SALE, invoiceNumber: '0009', invoiceDate: '2026-01-03' }]));
    api.delete.mockResolvedValue({ success: true });
    renderPage();
    expect(await screen.findByText(/dated 2026-01-03/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit invoice' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove invoice' }));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/admin/web-passes/sales/pay-1/invoice'));
  });

  it('warns about a paid buyer without access and offers no invoice yet', async () => {
    api.get.mockResolvedValue(page([{ ...SALE, status: 'unfinished' }]));
    renderPage();
    expect(await screen.findByText(/The buyer paid but the pass is not active/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Record invoice' })).toBeNull();
  });

  it('loads the next page and switches view', async () => {
    api.get
      .mockResolvedValueOnce(page([SALE], 'pay-1'))
      .mockResolvedValue(page([{ ...SALE, id: 'pay-2', buyerName: 'Ben Reyes' }]));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));
    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith('/admin/web-passes/sales', {
        params: { view: 'to_invoice', cursor: 'pay-1' },
      }),
    );
    expect(await screen.findByText('Ben Reyes')).toBeTruthy();
    expect(screen.getByText('Ana Cruz')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith('/admin/web-passes/sales', { params: { view: 'all' } }),
    );
  });
});
