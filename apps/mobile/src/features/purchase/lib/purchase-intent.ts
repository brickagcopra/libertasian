import { apiClient, ApiClientError } from '@/lib/api-client';

export type PurchaseIntentOutcome =
  | { kind: 'allowed' }
  /** Buying now would charge twice. `reason` is the server's text, shown as is. */
  | { kind: 'already_paid'; reason: string }
  /** No answer. Not the same as allowed: the account may already be paid up. */
  | { kind: 'unknown' };

const ALREADY_PAID_CODES = new Set(['web_pass_active', 'already_subscribed_elsewhere']);

/**
 * Refusals about WHO is buying, not about paying twice. The app has never
 * enforced these, and the server honours such a purchase, so they do not stop
 * one here either.
 */
const NOT_ABOUT_PAYING_TWICE = new Set(['not_billing_owner', 'multi_member_org']);

/**
 * Ask the server whether a store purchase would charge this account twice.
 * Called before the store sheet opens. Never throws.
 */
export async function checkPurchaseIntent(): Promise<PurchaseIntentOutcome> {
  try {
    await apiClient.post('/store/purchase-intent', {});
    return { kind: 'allowed' };
  } catch (error) {
    if (error instanceof ApiClientError && error.code) {
      if (ALREADY_PAID_CODES.has(error.code)) {
        return { kind: 'already_paid', reason: error.serverMessage };
      }
      if (NOT_ABOUT_PAYING_TWICE.has(error.code)) return { kind: 'allowed' };
    }
    return { kind: 'unknown' };
  }
}
