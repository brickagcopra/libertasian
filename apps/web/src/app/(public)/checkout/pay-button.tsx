'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import {
  isPaypalApproveUrl,
  useCreateWebPassOrder,
  useWebPassAvailability,
  WEB_PASS_ALREADY_ACTIVE_CODE,
  WEB_PASS_UNAVAILABLE_CODE,
  webPassErrorCode,
  type WebPassPeriod,
  type WebPassPlan,
} from '@/features/billing/hooks/use-web-passes';
import { useAuthStore } from '@/stores/auth-store';

const BUTTON_CLASS =
  'mt-5 block w-full rounded-full bg-gray-900 px-4 py-3 text-center text-sm font-semibold text-white no-underline disabled:cursor-not-allowed disabled:opacity-50';

interface PayButtonProps {
  plan: WebPassPlan;
  period: WebPassPeriod;
  /** Formatted total, e.g. "₱499". */
  priceLabel: string;
  /** This checkout page with its plan and period, for the sign-in round trip. */
  returnPath: string;
  /** Shown when payment is not open (copy lives with the page). */
  closedNotice: ReactNode;
}

/**
 * The pay step. Availability comes from the API, so the page opens the moment
 * PayPal is configured in production, with no web deploy. Signed out, the
 * button becomes a sign-in link that comes back here; signed in, it starts a
 * PayPal order and leaves for PayPal's approval page.
 */
export function PayButton({ plan, period, priceLabel, returnPath, closedNotice }: PayButtonProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const availability = useWebPassAvailability();
  const createOrder = useCreateWebPassOrder();
  const [closedByApi, setClosedByApi] = useState(false);
  const [error, setError] = useState<ReactNode>(null);
  const [redirecting, setRedirecting] = useState(false);

  const open = availability.data === true && !closedByApi;
  const label = `Pay ${priceLabel}`;

  async function pay() {
    setError(null);
    try {
      const order = await createOrder.mutateAsync({ plan, period });
      if (!isPaypalApproveUrl(order.approveUrl)) {
        setError('PayPal could not start the payment. Please try again.');
        return;
      }
      setRedirecting(true);
      window.location.assign(order.approveUrl);
    } catch (err) {
      const code = webPassErrorCode(err);
      if (code === WEB_PASS_UNAVAILABLE_CODE) {
        setClosedByApi(true);
      } else if (code === WEB_PASS_ALREADY_ACTIVE_CODE) {
        setError(
          <>
            Your account already has an active paid plan, so there is nothing to buy right now. See{' '}
            <Link href="/settings/billing" className="underline">
              Billing
            </Link>{' '}
            for when it ends.
          </>,
        );
      } else {
        setError('PayPal could not start the payment. Please try again in a moment.');
      }
    }
  }

  if (availability.isPending) {
    return (
      <button type="button" disabled className={BUTTON_CLASS}>
        {label}
      </button>
    );
  }

  if (!open) {
    return (
      <>
        <button type="button" disabled className={BUTTON_CLASS}>
          {label}
        </button>
        <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900" role="status">
          {closedNotice}
        </div>
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <Link href={`/login?from=${encodeURIComponent(returnPath)}`} className={BUTTON_CLASS}>
        Sign in to pay {priceLabel}
      </Link>
    );
  }

  const busy = createOrder.isPending || redirecting;
  return (
    <>
      <button type="button" onClick={pay} disabled={busy} aria-busy={busy} className={BUTTON_CLASS}>
        {busy ? 'Opening PayPal…' : label}
      </button>
      {error && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-900" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
