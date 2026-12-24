'use client';

import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';

export type PassSalesView = 'to_invoice' | 'invoiced' | 'unfinished' | 'all';

export interface PassSale {
  id: string;
  soldAt: string;
  description: string;
  /** Centavos. */
  amount: number;
  currency: string;
  status: 'paid' | 'refunded' | 'unfinished';
  moneyReceived: boolean;
  buyerName: string | null;
  buyerEmail: string | null;
  accountName: string;
  paypalOrderId: string;
  paypalCaptureId: string | null;
  refundedAmount: number | null;
  refundedAt: string | null;
  refundReason: string | null;
  isTest: boolean;
  invoiceNumber: string | null;
  /** Calendar day, YYYY-MM-DD. */
  invoiceDate: string | null;
}

interface PassSalesPage {
  success: boolean;
  data: PassSale[];
  meta: { nextCursor: string | null; counts: { toInvoice: number; unfinished: number } };
}

const passSalesKey = ['admin', 'pass-sales'] as const;

export function useAdminPassSales(view: PassSalesView) {
  return useInfiniteQuery({
    queryKey: [...passSalesKey, view],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      apiClient.get<PassSalesPage>('/admin/web-passes/sales', {
        params: { view, ...(pageParam && { cursor: pageParam }) },
      }),
    getNextPageParam: (last) => last.meta.nextCursor,
  });
}

export function useRecordPassInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; invoiceNumber: string; invoiceDate: string }) =>
      apiClient.put(`/admin/web-passes/sales/${id}/invoice`, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: passSalesKey }),
  });
}

export function useClearPassInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/admin/web-passes/sales/${id}/invoice`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: passSalesKey }),
  });
}
