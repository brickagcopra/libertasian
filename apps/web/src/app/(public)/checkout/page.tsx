import Link from 'next/link';

import { businessInfo } from '@/features/homepage/server/homepage-content';

import { getPassPrice, type PassPeriod, type PassPlan } from './pass-price';
import { PayButton } from './pay-button';

export const metadata = {
  title: 'Checkout',
  description:
    'Buy a prepaid LIBERTASIAN Edu or Pro pass on libertasian.com — one payment, a fixed period, no automatic renewal.',
};

const PLAN_NAMES: Record<PassPlan, string> = { edu: 'Edu', pro: 'Pro' };
const PLAN_SUMMARIES: Record<PassPlan, string> = {
  edu: 'For law students and bar reviewees: case digests, codals, bar practice and AI-assisted study tools.',
  pro: 'For practitioners: the research tools in Edu with higher usage limits.',
};

function pickPlan(value: string | string[] | undefined): PassPlan {
  return value === 'pro' ? 'pro' : 'edu';
}

function pickPeriod(value: string | string[] | undefined): PassPeriod {
  return value === 'annual' ? 'annual' : 'monthly';
}

function peso(amount: number): string {
  return `₱${amount.toLocaleString('en-PH')}`;
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const plan = pickPlan(params['plan']);
  const period = pickPeriod(params['period']);
  const { webPasses } = businessInfo.billing;
  const price = getPassPrice(plan, period);
  const days = webPasses.durationDays[period];
  const here = `/checkout?plan=${plan}&period=${period}`;
  const cancelled = params['cancelled'] === '1';

  return (
    <article className="mx-auto max-w-3xl px-6 py-16 text-sm text-gray-700">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-gray-900">Checkout</h1>
      {cancelled && (
        <p className="mt-4 rounded-lg bg-gray-100 p-3 text-gray-800" role="status">
          You left PayPal before paying, so nothing was charged. Your order is below if you want
          to try again.
        </p>
      )}
      <p className="mt-2 text-gray-500">
        Sold by <strong>{businessInfo.legalName}</strong>, {businessInfo.address.city},{' '}
        {businessInfo.address.country}. All amounts in Philippine Pesos (PHP).
      </p>

      <section aria-labelledby="plan-heading" className="mt-8 rounded-2xl border border-warm-ink/10 p-6">
        <h2 id="plan-heading" className="text-lg font-semibold text-gray-900">
          1. Choose your pass
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2" role="list">
          {(['edu', 'pro'] as const).map((p) => (
            <Link
              key={p}
              role="listitem"
              href={`/checkout?plan=${p}&period=${period}`}
              aria-current={p === plan ? 'true' : undefined}
              className={`block rounded-xl border p-4 no-underline ${
                p === plan ? 'border-gray-900 ring-2 ring-gray-900' : 'border-warm-ink/10'
              }`}
            >
              <span className="block font-semibold text-gray-900">{PLAN_NAMES[p]}</span>
              <span className="mt-1 block text-xs text-gray-500">{PLAN_SUMMARIES[p]}</span>
            </Link>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2" role="list">
          {(['monthly', 'annual'] as const).map((q) => (
            <Link
              key={q}
              role="listitem"
              href={`/checkout?plan=${plan}&period=${q}`}
              aria-current={q === period ? 'true' : undefined}
              className={`block rounded-xl border p-4 no-underline ${
                q === period ? 'border-gray-900 ring-2 ring-gray-900' : 'border-warm-ink/10'
              }`}
            >
              <span className="block font-semibold text-gray-900">
                {q === 'monthly' ? '1 month' : '1 year'} — {peso(getPassPrice(plan, q))}
              </span>
              <span className="mt-1 block text-xs text-gray-500">
                {webPasses.durationDays[q]} days of access, paid once
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-4">
          <Link href="/pricing" className="underline">
            Compare what each plan includes
          </Link>
        </p>
      </section>

      <section aria-labelledby="summary-heading" className="mt-6 rounded-2xl border border-warm-ink/10 p-6">
        <h2 id="summary-heading" className="text-lg font-semibold text-gray-900">
          2. Order summary
        </h2>
        <dl className="mt-4 space-y-2">
          <div className="flex justify-between gap-4">
            <dt>
              {businessInfo.tradeName} {PLAN_NAMES[plan]} — prepaid pass, {days} days
            </dt>
            <dd className="font-medium text-gray-900">{peso(price)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-warm-ink/10 pt-2">
            <dt className="font-semibold text-gray-900">Total</dt>
            <dd className="font-semibold text-gray-900">{peso(price)}</dd>
          </div>
        </dl>
        <ul className="mt-4 list-disc space-y-1 pl-5">
          <li>Prices include applicable Philippine taxes. We email an invoice for every purchase.</li>
          <li>
            Access starts {businessInfo.fulfillment.accessGrantedAt} and lasts {days} days, on
            libertasian.com and in the {businessInfo.tradeName} app with the same account.
          </li>
          <li>
            This is a one-time payment. It does not renew and you will not be charged again; buy
            another pass when it ends.
          </li>
          <li>
            Digital service: nothing is shipped. Full refund on request within{' '}
            {webPasses.refundWindowDays} days of purchase — see our{' '}
            <Link href="/refund-policy" className="underline">
              Refund Policy
            </Link>
            .
          </li>
        </ul>
      </section>

      <section aria-labelledby="pay-heading" className="mt-6 rounded-2xl border border-warm-ink/10 p-6">
        <h2 id="pay-heading" className="text-lg font-semibold text-gray-900">
          3. Sign in and pay
        </h2>
        <p className="mt-3">
          The pass is added to your {businessInfo.tradeName} account, so you{' '}
          <Link href={`/login?from=${encodeURIComponent(here)}`} className="underline">
            sign in
          </Link>{' '}
          or{' '}
          <Link href={`/register?from=${encodeURIComponent(here)}`} className="underline">
            create a free account
          </Link>{' '}
          before paying.
        </p>
        <p className="mt-3">
          Pay by {webPasses.methods.slice(0, -1).join(', ')} or{' '}
          {webPasses.methods[webPasses.methods.length - 1]}. Payments are processed securely by{' '}
          {webPasses.processor}; {businessInfo.legalName} never sees or stores your card details.
        </p>
        <p className="mt-3 text-xs text-gray-500">
          By paying you agree to our{' '}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/refund-policy" className="underline">
            Refund Policy
          </Link>
          . {businessInfo.tradeName} is a legal research and study tool, not a law firm, and does
          not give legal advice.
        </p>

        <PayButton
          plan={plan}
          period={period}
          priceLabel={peso(price)}
          returnPath={here}
          closedNotice={
            <>
              Website payment opens as soon as {webPasses.processor} completes the verification of
              our merchant account. Until then you can get {PLAN_NAMES[plan]} at the same price in
              the {businessInfo.tradeName} app through {businessInfo.billing.stores.join(' or ')}.
              Questions:{' '}
              <a href={`mailto:${businessInfo.email}`} className="underline">
                {businessInfo.email}
              </a>
              .
            </>
          }
        />
      </section>
    </article>
  );
}
