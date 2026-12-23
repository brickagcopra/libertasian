'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiClient, ApiClientError } from '@/lib/api-client';

/**
 * Website prepaid passes (Edu/Pro, paid once through PayPal). The API owns
 * the price and the grant; the web only starts the order, sends the buyer to
 * PayPal, and confirms the payment when PayPal sends them back.
 */

export type WebPassPlan = 'edu' | 'pro';
export type WebPassPeriod = 'monthly' | 'annual';

export interface WebPassCaptureResult {
  /** granted: the pass is active. pending: PayPal is still clearing the payment. */
  status: 'granted' | 'pending';
  plan: WebPassPlan;
  period: WebPassPeriod;
  expiresAt: string | null;
}

/** API error codes the checkout reacts to (see web-passes.service.ts). */
export const WEB_PASS_UNAVAILABLE_CODE = 'web_pass_checkout_unavailable';
export const WEB_PASS_ALREADY_ACTIVE_CODE = 'plan_already_active';

/** PayPal order ids are upper-case alphanumerics (same rule as the API). */
export const PAYPAL_ORDER_ID_RE = /^[A-Z0-9]{10,40}$/;

/** The API error `code`, when the body carried one. */
export function webPassErrorCode(err: unknown): string | null {
  if (!(err instanceof ApiClientError)) return null;
  const body = err.body;
  if (typeof body === 'object' && body !== null && 'code' in body) {
    const code = (body as { code: unknown }).code;
    return typeof code === 'string' ? code : null;
  }
  return null;
}

/**
 * Only ever leave the site for PayPal. The approve URL comes from our API,
 * but a redirect is the one place a wrong value turns into a phishing hop.
 */
export function isPaypalApproveUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    return url.hostname === 'paypal.com' || url.hostname.endsWith('.paypal.com');
  } catch {
    return false;
  }
}

/** Whether payment is open right now. Public: no session needed. */
export function useWebPassAvailability() {
  return useQuery<boolean>({
    queryKey: ['web-passes', 'availability'],
    queryFn: async () => {
      const res = await apiClient.get<{ data: { available: boolean } }>('/web-passes/availability');
      return res.data.available === true;
    },
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useCreateWebPassOrder() {
  return useMutation({
    mutationFn: async (input: { plan: WebPassPlan; period: WebPassPeriod }) => {
      const res = await apiClient.post<{ data: { orderId: string; approveUrl: string } }>(
        '/web-passes/orders',
        input,
      );
      return res.data;
    },
  });
}

export function useCaptureWebPassOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      const res = await apiClient.post<{ data: WebPassCaptureResult }>(
        `/web-passes/orders/${encodeURIComponent(orderId)}/capture`,
      );
      return res.data;
    },
    onSuccess: (result) => {
      if (result.status === 'granted') {
        // Plan, entitlements, quotas and every gated screen change with the pass.
        void queryClient.invalidateQueries();
      }
    },
  });
}
