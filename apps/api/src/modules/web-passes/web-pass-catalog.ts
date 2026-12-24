/**
 * What the website sells: prepaid passes, one payment for a fixed period,
 * nothing renews (decision 2026-12-21).
 *
 * Prices are the App Store prices in whole pesos and MUST match
 * `businessInfo.billing.storePrices.*.appStore` in apps/web
 * (features/homepage/server/homepage-content.ts), which /pricing and /checkout
 * display. The server never trusts a client-sent amount: the order is created
 * from this table, and a capture is accepted only for exactly this amount.
 *
 * Only `edu` and `pro` exist here, so no request can buy `team` or
 * `enterprise` through this path.
 */

export const WEB_PASS_PLANS = ['edu', 'pro'] as const;
export type WebPassPlan = (typeof WEB_PASS_PLANS)[number];

export const WEB_PASS_PERIODS = ['monthly', 'annual'] as const;
export type WebPassPeriod = (typeof WEB_PASS_PERIODS)[number];

export const WEB_PASS_CURRENCY = 'PHP';

const PRICE_PESOS: Record<WebPassPlan, Record<WebPassPeriod, number>> = {
  edu: { monthly: 499, annual: 4990 },
  pro: { monthly: 1990, annual: 19990 },
};

export const WEB_PASS_DURATION_DAYS: Record<WebPassPeriod, number> = {
  monthly: 30,
  annual: 365,
};

const PLAN_NAME: Record<WebPassPlan, string> = { edu: 'Edu', pro: 'Pro' };

export interface WebPassProduct {
  plan: WebPassPlan;
  period: WebPassPeriod;
  /** Price in centavos. */
  amountMinor: number;
  currency: typeof WEB_PASS_CURRENCY;
  durationDays: number;
  description: string;
}

export function getWebPassProduct(plan: WebPassPlan, period: WebPassPeriod): WebPassProduct {
  const durationDays = WEB_PASS_DURATION_DAYS[period];
  return {
    plan,
    period,
    amountMinor: PRICE_PESOS[plan][period] * 100,
    currency: WEB_PASS_CURRENCY,
    durationDays,
    description: `LIBERTASIAN ${PLAN_NAME[plan]} prepaid pass, ${durationDays} days`,
  };
}

export function isWebPassPlan(value: unknown): value is WebPassPlan {
  return typeof value === 'string' && (WEB_PASS_PLANS as readonly string[]).includes(value);
}

export function isWebPassPeriod(value: unknown): value is WebPassPeriod {
  return typeof value === 'string' && (WEB_PASS_PERIODS as readonly string[]).includes(value);
}

/** `subscriptions.provider` / `payments.provider` value for website passes. */
export const WEB_PASS_PROVIDER = 'paypal';
