import { businessInfo } from '@/features/homepage/server/homepage-content';

export type PassPlan = 'edu' | 'pro';
export type PassPeriod = 'monthly' | 'annual';

/** Website pass price in whole pesos: the App Store price (decision 2026-12-21). */
export function getPassPrice(plan: PassPlan, period: PassPeriod): number {
  return businessInfo.billing.storePrices[plan][period].appStore;
}
