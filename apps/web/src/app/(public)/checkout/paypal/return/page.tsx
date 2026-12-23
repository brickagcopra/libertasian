'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

import {
  PAYPAL_ORDER_ID_RE,
  useCaptureWebPassOrder,
  type WebPassCaptureResult,
} from '@/features/billing/hooks/use-web-passes';
import { businessInfo } from '@/features/homepage/server/homepage-content';
import { ApiClientError } from '@/lib/api-client';

/**
 * Where PayPal sends the buyer after they approve: /checkout/paypal/return
 * ?token=<orderId>&PayerID=…. Confirming here takes the money and activates
 * the pass. The API makes this idempotent (reload, second tab, and the
 * webhook arriving first all resolve to the same result), so "Check again"
 * simply confirms once more.
 *
 * Not a public route: it needs the buyer's session. A signed-out arrival is
 * sent through /login?from=… by the middleware with the query intact.
 */

const PLAN_NAMES = { edu: 'Edu', pro: 'Pro' } as const;

type ReturnState =
  | { kind: 'confirming' }
  | { kind: 'granted'; result: WebPassCaptureResult }
  | { kind: 'pending'; result: WebPassCaptureResult }
  | { kind: 'failed'; message: string }
  | { kind: 'retryable'; message: string }
  | { kind: 'invalid' };

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Manila',
  });
}

function stateForError(err: unknown): ReturnState {
  if (err instanceof ApiClientError) {
    // 402: declined, nothing charged. 409: this order already failed or was
    // refunded. 404: not an order of this account.
    if (err.statusCode === 402 || err.statusCode === 409) return { kind: 'failed', message: err.message };
    if (err.statusCode === 404) return { kind: 'invalid' };
  }
  return {
    kind: 'retryable',
    message: 'We could not confirm the payment with PayPal yet. If you paid, nothing is lost: try again in a minute.',
  };
}

function PaypalReturnContent() {
  const searchParams = useSearchParams();
  const token = searchParams?.get('token') ?? null;
  const orderId = token && PAYPAL_ORDER_ID_RE.test(token) ? token : null;
  const capture = useCaptureWebPassOrder();
  const { mutateAsync } = capture;
  const [state, setState] = useState<ReturnState>(orderId ? { kind: 'confirming' } : { kind: 'invalid' });
  const started = useRef(false);

  const confirm = useCallback(async () => {
    if (!orderId) return;
    setState({ kind: 'confirming' });
    try {
      const result = await mutateAsync(orderId);
      setState(result.status === 'granted' ? { kind: 'granted', result } : { kind: 'pending', result });
    } catch (err) {
      setState(stateForError(err));
    }
  }, [mutateAsync, orderId]);

  useEffect(() => {
    // Once per page load, even under React's double-run in development.
    if (started.current) return;
    started.current = true;
    void confirm();
  }, [confirm]);

  return (
    <article className="mx-auto max-w-xl px-6 py-16 text-sm text-gray-700">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-gray-900">
        {state.kind === 'granted' ? 'Your pass is active' : 'Payment'}
      </h1>

      <div className="mt-6 rounded-2xl border border-warm-ink/10 p-6" aria-live="polite">
        {state.kind === 'confirming' && (
          <p role="status">Confirming your payment with PayPal… Please keep this page open.</p>
        )}

        {state.kind === 'granted' && (
          <>
            <p>
              Thank you. {PLAN_NAMES[state.result.plan]} is now active on your account
              {state.result.expiresAt ? <> until <strong>{formatDate(state.result.expiresAt)}</strong></> : null}, on
              libertasian.com and in the LIBERTASIAN app. It does not renew and you will not be
              charged again. We email an invoice for the purchase.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/search"
                className="rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white no-underline"
              >
                Start researching
              </Link>
              <Link href="/settings/billing" className="rounded-full border px-4 py-2 text-sm no-underline">
                View billing
              </Link>
            </div>
          </>
        )}

        {state.kind === 'pending' && (
          <>
            <p role="status">
              PayPal accepted your payment and is still clearing it. Your{' '}
              {PLAN_NAMES[state.result.plan]} pass is activated automatically as soon as it clears,
              usually within minutes; you do not need to pay again.
            </p>
            <button
              type="button"
              onClick={() => void confirm()}
              className="mt-5 rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Check again
            </button>
          </>
        )}

        {state.kind === 'retryable' && (
          <>
            <p role="alert">{state.message}</p>
            <button
              type="button"
              onClick={() => void confirm()}
              className="mt-5 rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </>
        )}

        {state.kind === 'failed' && (
          <>
            <p role="alert">{state.message}</p>
            <Link
              href="/checkout"
              className="mt-5 inline-block rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white no-underline"
            >
              Back to checkout
            </Link>
          </>
        )}

        {state.kind === 'invalid' && (
          <>
            <p role="alert">
              This link does not match a payment on your account. If you were charged, email{' '}
              <a href={`mailto:${businessInfo.email}`} className="underline">
                {businessInfo.email}
              </a>{' '}
              with your PayPal receipt.
            </p>
            <Link href="/checkout" className="mt-5 inline-block underline">
              Back to checkout
            </Link>
          </>
        )}
      </div>
    </article>
  );
}

export default function PaypalReturnPage() {
  return (
    <Suspense fallback={null}>
      <PaypalReturnContent />
    </Suspense>
  );
}
