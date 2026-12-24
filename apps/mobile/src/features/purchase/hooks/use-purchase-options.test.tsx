import { Alert, Platform } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';

import { apiClient } from '@/lib/api-client';

import { mobileAnalytics } from '@/lib/analytics';

import { offeringKeys, offeringsQueryOptions } from './use-offerings';

import {
  ALREADY_PAID_TITLE,
  INTENT_UNKNOWN_NOTICE,
  PURCHASE_CONFIRMED_NOTICE,
  PURCHASE_FAILED_NOTICE,
  MANAGE_FAILED_NOTICE,
  RESTORE_CONFIRMED_NOTICE,
  RESTORE_FAILED_NOTICE,
  RESTORE_NOTHING_NOTICE,
  SDK_CONFIGURE_TIMEOUT_MS,
  usePurchaseOptions,
} from './use-purchase-options';

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const mockConfigurePurchases = jest.fn();
const mockPurchasePackage = jest.fn();
const mockRestorePurchases = jest.fn();
const mockGetOfferings = jest.fn();
const mockGetProducts = jest.fn();
const mockPurchaseStoreProduct = jest.fn();
const mockGetCustomerInfo = jest.fn();
const mockShowManageSubscriptions = jest.fn();
const mockOpenStoreAccountPage = jest.fn();
const mockCheckPurchaseIntent = jest.fn();

/** A `CustomerInfo` the store considers entitled. */
const ENTITLED = { entitlements: { active: { pro: { isActive: true } } } };
/** A `CustomerInfo` the store considers to own nothing. */
const NOT_ENTITLED = { entitlements: { active: {} } };

jest.mock('../lib/purchases-sdk', () => ({
  __esModule: true,
  configurePurchases: (...args: unknown[]) => mockConfigurePurchases(...args),
  getPurchases: () => ({
    getOfferings: mockGetOfferings,
    getProducts: mockGetProducts,
    purchasePackage: mockPurchasePackage,
    purchaseStoreProduct: mockPurchaseStoreProduct,
    restorePurchases: mockRestorePurchases,
    getCustomerInfo: mockGetCustomerInfo,
    showManageSubscriptions: mockShowManageSubscriptions,
  }),
  isUserCancelled: (error: unknown) =>
    typeof error === 'object' && error !== null && 'userCancelled' in error,
  // NOT mocked away. This is the predicate the whole fix turns on, so the hook
  // must be exercised against the real one — a stub here would let a broken
  // `hasActiveEntitlement` pass every case below.
  hasActiveEntitlement: (info: unknown) =>
    jest.requireActual('../lib/purchases-sdk').hasActiveEntitlement(info),
  subscriptionOrigin: (info: unknown, platform: string) =>
    jest.requireActual('../lib/purchases-sdk').subscriptionOrigin(info, platform),
}));

// `purchase-intent.test.ts` covers how the server's answers map to these.
jest.mock('../lib/purchase-intent', () => ({
  checkPurchaseIntent: () => mockCheckPurchaseIntent(),
}));

jest.mock('@/lib/store-account-page', () => ({
  openStoreAccountPage: (...args: unknown[]) => mockOpenStoreAccountPage(...args),
}));

jest.mock('@/providers/auth-provider', () => ({
  __esModule: true,
  useAuth: () => ({ user: { organizationId: ORG_ID } }),
}));

// The real analytics client pulls in expo-sqlite / NetInfo / MMKV, none of
// which resolve in this runner. `purchase-telemetry.test.ts` covers the
// payloads; here we only assert WHICH events the hook decides to fire.
jest.mock('@/lib/analytics', () => ({
  __esModule: true,
  mobileAnalytics: { track: jest.fn(), trackPreAuth: jest.fn() },
}));

const MONTHLY = 'com.libertasian.pro.monthly' as const;

function product(identifier: string) {
  return {
    identifier,
    title: 'LIBERTASIAN Pro',
    priceString: '₱1,699.00',
    subscriptionPeriod: 'P1M',
  };
}

function pkg(identifier: string) {
  return { identifier: `$rc_${identifier}`, product: product(identifier) };
}

const track = mobileAnalytics.track as jest.Mock;
const trackedEvents = () => track.mock.calls.map((call) => call[0] as string);

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

/** Render and wait for the offering to resolve to `ready`. */
async function renderReady() {
  const view = renderHook(() => usePurchaseOptions(), { wrapper });
  await waitFor(() => expect(view.result.current.status).toBe('ready'));
  return view;
}

/**
 * Render and wait for the store to run out of answers.
 *
 * FAKE TIMERS ARE LOAD-BEARING. Reaching `unavailable` now means exhausting
 * the offering query's three retries at 1s / 2s / 4s — seven seconds of real
 * waiting, past jest's default timeout. The query's own `retry` overrides the
 * client default, so the wrapper's `retry: false` cannot switch it off, and
 * switching it off here would stop exercising the retry the fix adds.
 */
async function renderUnavailable() {
  jest.useFakeTimers();
  try {
    const view = renderHook(() => usePurchaseOptions(), { wrapper });
    await waitFor(() => expect(view.result.current.status).toBe('unavailable'), {
      timeout: 30_000,
    });
    return view;
  } finally {
    jest.useRealTimers();
  }
}

/** Every payload sent under one event name, in order. */
const trackedPayloads = (name: string) =>
  track.mock.calls
    .filter((call) => call[0] === name)
    .map((call) => call[1] as Record<string, unknown>);

/** `/quotas/usage` for an account on the free corpus, and for an entitled one. */
const FREE_QUOTAS = { quotas: {}, activeBonuses: [], previewOnly: true };
const ENTITLED_QUOTAS = { ...FREE_QUOTAS, previewOnly: false };

describe('usePurchaseOptions', () => {
  let post: jest.SpyInstance;
  let get: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockConfigurePurchases.mockResolvedValue(true);
    mockCheckPurchaseIntent.mockResolvedValue({ kind: 'allowed' });
    mockGetOfferings.mockResolvedValue({
      current: { availablePackages: [pkg(MONTHLY)] },
    });
    // The direct-store fallback is reached only when the offering yields
    // nothing; it answers empty unless a case says otherwise.
    mockGetProducts.mockResolvedValue([]);
    mockPurchaseStoreProduct.mockResolvedValue({ customerInfo: ENTITLED });
    // The store's own view is the default happy path: a purchase that went
    // through leaves an active entitlement on `customerInfo`.
    mockPurchasePackage.mockResolvedValue({ customerInfo: ENTITLED });
    mockRestorePurchases.mockResolvedValue(ENTITLED);
    mockGetCustomerInfo.mockResolvedValue(NOT_ENTITLED);
    // Resolve with the UNWRAPPED body, never `{ success, data }`. `apiClient`
    // strips the envelope itself (`unwrapEnvelope`), so a mock that returns the
    // wrapped shape describes a response this code never sees. These mocks used
    // to be wrapped, which is precisely what let the double-unwrap in
    // `store-sync.ts` pass its tests while every real restore silently failed.
    post = jest.spyOn(apiClient, 'post');
    get = jest.spyOn(apiClient, 'get').mockResolvedValue(FREE_QUOTAS);
  });

  afterEach(() => {
    post.mockRestore();
    get.mockRestore();
  });

  // ---- D11: the App User ID is the organization id ----

  it('configures the SDK with the organization id as appUserID', async () => {
    // The server resolves a webhook's `app_user_id` straight to an organization
    // row. A user id, or an SDK-generated anonymous id, would produce purchases
    // the server cannot attribute to any tenant.
    await renderReady();
    expect(mockConfigurePurchases).toHaveBeenCalledWith(ORG_ID);
  });

  it('is unavailable when the SDK cannot be configured', async () => {
    // No RevenueCat key, or a binary without the native module. Neither is an
    // error the user can act on.
    mockConfigurePurchases.mockResolvedValue(false);
    const { result } = renderHook(() => usePurchaseOptions(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('unavailable'));
    expect(result.current.plans).toEqual([]);
  });

  // ---- Purchase ----

  it('purchases the package for the requested product id', async () => {
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    expect(mockPurchasePackage).toHaveBeenCalledTimes(1);
    expect(mockPurchasePackage.mock.calls[0]![0].product.identifier).toBe(MONTHLY);
  });

  it('NEVER purchases an unmapped product id', async () => {
    // The id has no package in the offering because `useOfferings` filtered it
    // out. This is the second of the two guards: even if a caller asked for
    // `team`, there is nothing to hand the SDK.
    const { result } = await renderReady();

    await act(async () => result.current.purchase('com.libertasian.edu.annual'));

    expect(mockPurchasePackage).not.toHaveBeenCalled();
  });

  it('reconciles with the server after a successful purchase', async () => {
    post.mockResolvedValue({ status: 'processed' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    // D12 — the server is asked to PULL. Nothing about the entitlement is sent.
    expect(post).toHaveBeenCalledWith('/store/sync');
    expect(post.mock.calls[0]).toHaveLength(1);
    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
  });

  // ---- 2.1(b): the App Review transcript ----

  /**
   * THE REJECTION, reproduced exactly.
   *
   * App Review buys in the sandbox. The API ignores sandbox events in
   * production on purpose (D10 — `checkEnvironment`, and `syncFromStore`'s
   * `wantedEnvironment` filter), so `POST /store/sync` answers
   * `{status:'noop',detail:'in_sync'}` for a purchase that WORKED. The screen
   * read that as "we could not confirm that yet" and showed it after the money
   * was taken; Apple rejected the build on that line.
   *
   * The store is now the authority on completion. This case fails against the
   * old code.
   */
  it('confirms the purchase when the store says so and the server answers in_sync', async () => {
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
    // The reviewer must not be able to read failure into it, in any wording.
    expect(result.current.notice).not.toMatch(/could not|error|fail|sorry|problem/i);
    // And the server was still asked — it remains the authority on entitlement.
    expect(post).toHaveBeenCalledWith('/store/sync');
  });

  it('confirms on a sandbox purchase whatever the platform', async () => {
    // Play test-track purchases are reported as sandbox too, so nothing here
    // may key off `Platform.OS`. Same server answer, same outcome.
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
  });

  it('confirms the purchase even when the server cannot be reached', async () => {
    // The store took the money and reports the entitlement. A server the client
    // could not reach says nothing about that.
    post.mockRejectedValue(new Error('network down'));
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
  });

  it('confirms on the SERVER answer when the store reports nothing', async () => {
    // The other direction: no active entitlement on `customerInfo` yet, but the
    // server reconciled one. Either authority saying yes is enough.
    mockPurchasePackage.mockResolvedValue({ customerInfo: NOT_ENTITLED });
    post.mockResolvedValue({ status: 'processed' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
  });

  it('reports a failure only when NEITHER the store nor the server has it', async () => {
    mockPurchasePackage.mockResolvedValue({ customerInfo: NOT_ENTITLED });
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_FAILED_NOTICE),
    );
  });

  it('survives a customerInfo with no entitlements block at all', async () => {
    // `CustomerInfo` crosses a native bridge; a partial object must read as
    // "not entitled", never throw. The old mock returned exactly this.
    mockPurchasePackage.mockResolvedValue({ customerInfo: {} });
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_FAILED_NOTICE),
    );
  });

  // ---- A rejection is not proof of failure ----

  /**
   * Tapping a plan you already own makes the SDK throw
   * PRODUCT_ALREADY_PURCHASED. The old code rendered that as the unconfirmed
   * line; rendering it as a failure would be worse. We ask the STORE who owns
   * this instead — never the error code, never its message text, both of which
   * differ per platform and per SDK version.
   */
  it('confirms when the purchase throws but the store reports an entitlement', async () => {
    mockPurchasePackage.mockRejectedValue(new Error('PRODUCT_ALREADY_PURCHASED'));
    mockGetCustomerInfo.mockResolvedValue(ENTITLED);
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();
    // The on-open ownership check is not the call under test.
    await waitFor(() => expect(mockGetCustomerInfo).toHaveBeenCalled());
    mockGetCustomerInfo.mockClear();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
    expect(mockGetCustomerInfo).toHaveBeenCalledTimes(1);
    // Still reconciled, so the entitlement the server serves catches up.
    expect(post).toHaveBeenCalledWith('/store/sync');
  });

  it('reports a failure when the purchase throws and the store has nothing', async () => {
    mockPurchasePackage.mockRejectedValue(new Error('store down'));
    mockGetCustomerInfo.mockResolvedValue(NOT_ENTITLED);
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_FAILED_NOTICE),
    );
  });

  it('reports a failure when even getCustomerInfo throws', async () => {
    // Nothing left to ask. It must fall through to the failure line, not crash
    // the screen with an unhandled rejection.
    mockPurchasePackage.mockRejectedValue(new Error('store down'));
    mockGetCustomerInfo.mockRejectedValue(new Error('bridge gone'));
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_FAILED_NOTICE),
    );
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it('says nothing at all when the user dismisses the store sheet', async () => {
    // A cancelled purchase is not a failure and gets no message — and it must
    // not go asking the store about an entitlement nobody tried to buy.
    mockPurchasePackage.mockRejectedValue({ userCancelled: true });
    const { result } = await renderReady();
    // The on-open ownership check is not the call under test.
    await waitFor(() => expect(mockGetCustomerInfo).toHaveBeenCalled());
    mockGetCustomerInfo.mockClear();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.notice).toBeNull();
    expect(mockGetCustomerInfo).not.toHaveBeenCalled();
  });

  it('clears busy even when the purchase throws', async () => {
    mockPurchasePackage.mockRejectedValue(new Error('store down'));
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  // ---- Restore ----

  it('restores through the SDK and then reconciles', async () => {
    post.mockResolvedValue({ status: 'processed' });
    const { result } = await renderReady();

    await act(async () => result.current.restore());

    expect(mockRestorePurchases).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/store/sync');
    await waitFor(() =>
      expect(result.current.notice).toBe(RESTORE_CONFIRMED_NOTICE),
    );
  });

  /**
   * The restore half of the 2.1(b) transcript. A reviewer who taps Restore
   * after buying gets the same sandbox-ignoring `in_sync` answer, and used to
   * be told there was nothing on their store account — about a purchase they
   * had just made. Fails against the old code.
   */
  it('confirms the restore when the store has it and the server answers in_sync', async () => {
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.restore());

    await waitFor(() =>
      expect(result.current.notice).toBe(RESTORE_CONFIRMED_NOTICE),
    );
    expect(result.current.notice).not.toMatch(/could not|error|fail|sorry|problem/i);
  });

  it('says nothing was restored, neutrally, when neither side has anything', async () => {
    mockRestorePurchases.mockResolvedValue(NOT_ENTITLED);
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.restore());

    await waitFor(() => expect(result.current.notice).toBe(RESTORE_NOTHING_NOTICE));
    // Names no other account and no plan — §7's rule for the "already in use"
    // case, applied to every empty restore.
    expect(RESTORE_NOTHING_NOTICE).not.toMatch(/pro|edu|plan|account is/i);
  });

  /**
   * The catch used to set RESTORE_NOTHING_NOTICE, so a store that could not be
   * reached at all was reported as a store account with nothing on it — which
   * tells an entitled user their purchase does not exist.
   *
   * The prod tell: `reconcile()` POSTs `/store/sync` unconditionally after a
   * restore, and a full day of nginx logs contains no `/store/sync` request at
   * all. Every restore was throwing before it got that far, wearing the empty
   * result's message.
   */
  it('reports a thrown restore as a failure, NOT as an empty store account', async () => {
    mockRestorePurchases.mockRejectedValue(new Error('store unreachable'));
    const { result } = await renderReady();

    await act(async () => result.current.restore());

    await waitFor(() => expect(result.current.notice).toBe(RESTORE_FAILED_NOTICE));
    expect(result.current.notice).not.toBe(RESTORE_NOTHING_NOTICE);
    // It never reached the server, so it must not claim anything about the
    // store account.
    expect(post).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it('says nothing at all when the user dismisses the restore sheet', async () => {
    // Same rule as `purchase()`: a cancellation is not a failure.
    mockRestorePurchases.mockRejectedValue({ userCancelled: true });
    const { result } = await renderReady();

    await act(async () => result.current.restore());

    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.notice).toBeNull();
  });

  // ---- the SDK has THREE states, not two ----

  /**
   * THE REJECTION'S OTHER HALF. `sdkReady` was a boolean, so the ordinary
   * moments before `configurePurchases()` resolves — it awaits a native bridge
   * and can `logIn()` over the network — rendered as `unavailable`, the
   * permanent dead end. A reviewer who read "Plans are not available right
   * now" on arrival and moved on saw a purchase screen that never worked.
   */
  it('renders LOADING, never unavailable, while the SDK is still configuring', async () => {
    mockConfigurePurchases.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => usePurchaseOptions(), { wrapper });

    expect(result.current.status).toBe('loading');
    // And it has said nothing to telemetry yet, because nothing has happened.
    expect(trackedEvents()).toEqual([]);
  });

  it('gives up after the watchdog rather than spinning forever', async () => {
    // `configurePurchases()` resolves rather than throws on every failure it
    // knows about, but it awaits a native bridge. A promise that never settles
    // must not leave the screen loading with no way out.
    jest.useFakeTimers();
    try {
      mockConfigurePurchases.mockReturnValue(new Promise(() => {}));
      const { result } = renderHook(() => usePurchaseOptions(), { wrapper });
      expect(result.current.status).toBe('loading');

      act(() => {
        jest.advanceTimersByTime(SDK_CONFIGURE_TIMEOUT_MS + 1);
      });

      expect(result.current.status).toBe('unavailable');
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not fire the watchdog once the SDK has configured', async () => {
    jest.useFakeTimers();
    try {
      const view = renderHook(() => usePurchaseOptions(), { wrapper });
      await waitFor(() => expect(view.result.current.status).toBe('ready'));

      act(() => {
        jest.advanceTimersByTime(SDK_CONFIGURE_TIMEOUT_MS * 3);
      });

      expect(view.result.current.status).toBe('ready');
    } finally {
      jest.useRealTimers();
    }
  });

  // ---- retry ----

  it('retry() reconfigures the SDK and asks the store again', async () => {
    // Both halves are needed. A refetch alone would not help an SDK that never
    // configured; reconfiguring alone would hit the 5-minute staleTime and
    // change nothing on screen.
    const { result } = await renderReady();
    expect(mockConfigurePurchases).toHaveBeenCalledTimes(1);
    expect(mockGetOfferings).toHaveBeenCalledTimes(1);

    await act(async () => result.current.retry());

    await waitFor(() =>
      expect(mockGetOfferings.mock.calls.length).toBeGreaterThan(1),
    );
    expect(mockConfigurePurchases).toHaveBeenCalledTimes(2);
  });

  it('retry() recovers a screen that had nothing to sell', async () => {
    // The whole point of the affordance: the state used to be terminal.
    mockGetOfferings.mockResolvedValue({ current: { availablePackages: [] } });
    const { result } = await renderUnavailable();

    mockGetOfferings.mockResolvedValue({
      current: { availablePackages: [pkg(MONTHLY)] },
    });
    await act(async () => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.plans.map((plan) => plan.productId)).toEqual([MONTHLY]);
  });

  it('retry() clears a stale notice', async () => {
    mockPurchasePackage.mockRejectedValue(new Error('store down'));
    const { result } = await renderReady();
    await act(async () => result.current.purchase(MONTHLY));
    await waitFor(() => expect(result.current.notice).toBe(PURCHASE_FAILED_NOTICE));

    await act(async () => result.current.retry());

    expect(result.current.notice).toBeNull();
  });

  // ---- the direct-product fallback ----

  /** Render with the offering empty, so the store answers directly. */
  async function renderProductsPath() {
    mockGetOfferings.mockResolvedValue({ current: { availablePackages: [] } });
    mockGetProducts.mockResolvedValue([product(MONTHLY)]);
    const view = renderHook(() => usePurchaseOptions(), { wrapper });
    await waitFor(() => expect(view.result.current.status).toBe('ready'));
    return view;
  }

  it('buys through purchaseStoreProduct when the plans came from the store', async () => {
    // There is no package on this path — `getProducts()` returns raw store
    // products — so `purchasePackage` has nothing to be handed.
    const { result } = await renderProductsPath();

    await act(async () => result.current.purchase(MONTHLY));

    expect(mockPurchaseStoreProduct).toHaveBeenCalledTimes(1);
    expect(mockPurchaseStoreProduct.mock.calls[0]![0].identifier).toBe(MONTHLY);
    expect(mockPurchasePackage).not.toHaveBeenCalled();
  });

  it('confirms a fallback-path purchase the same way', async () => {
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderProductsPath();

    await act(async () => result.current.purchase(MONTHLY));

    await waitFor(() =>
      expect(result.current.notice).toBe(PURCHASE_CONFIRMED_NOTICE),
    );
  });

  it('NEVER purchases an unmapped product id on the fallback path either', async () => {
    // The guard is per-path, not per-hook. An id absent from
    // STORE_PRODUCT_IDS was already filtered out of `productsByProductId`, so
    // there is nothing to hand the SDK here either.
    const { result } = await renderProductsPath();

    await act(async () => result.current.purchase('com.libertasian.edu.annual'));

    expect(mockPurchaseStoreProduct).not.toHaveBeenCalled();
    expect(mockPurchasePackage).not.toHaveBeenCalled();
  });

  it('never mixes the paths: an offering-path plan is bought as a package', async () => {
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));

    expect(mockPurchasePackage).toHaveBeenCalledTimes(1);
    expect(mockPurchaseStoreProduct).not.toHaveBeenCalled();
  });

  // ---- telemetry ----

  it('reports a ready surface once, with the source that produced it', async () => {
    await renderReady();

    await waitFor(() =>
      expect(trackedPayloads('purchase_surface_ready')).toHaveLength(1),
    );
    expect(trackedPayloads('purchase_surface_ready')[0]).toMatchObject({
      planCount: 1,
      source: 'offering',
    });
  });

  it('reports an unavailable surface ONCE, with the machine reason', async () => {
    // The screen re-renders on every query state change and the state is
    // sticky; one event per render would bury the signal.
    mockGetOfferings.mockResolvedValue({ current: null });
    mockGetProducts.mockResolvedValue([]);
    await renderUnavailable();

    const unavailable = trackedPayloads('purchase_surface_unavailable');
    expect(unavailable).toHaveLength(1);
    expect(unavailable[0]).toMatchObject({ reason: 'offering_null' });
  });

  it('reports the SDK failing to configure as its own reason', async () => {
    mockConfigurePurchases.mockResolvedValue(false);
    const { result } = renderHook(() => usePurchaseOptions(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('unavailable'));

    const unavailable = trackedPayloads('purchase_surface_unavailable');
    expect(unavailable).toHaveLength(1);
    expect(unavailable[0]).toMatchObject({ reason: 'sdk_failed' });
  });

  it('reports the outcome of a purchase and of a restore', async () => {
    post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
    const { result } = await renderReady();

    await act(async () => result.current.purchase(MONTHLY));
    await act(async () => result.current.restore());

    expect(trackedEvents()).toContain('purchase_result');
    expect(trackedEvents()).toContain('restore_result');
  });

  it('reports a cancelled sheet as cancelled, not as a failure', async () => {
    mockPurchasePackage.mockRejectedValue({ userCancelled: true });
    const { result } = await renderReady();
    // The on-open ownership check is not the call under test.
    await waitFor(() => expect(mockGetCustomerInfo).toHaveBeenCalled());
    mockGetCustomerInfo.mockClear();

    await act(async () => result.current.purchase(MONTHLY));

    expect(trackedPayloads('purchase_result').map((p) => p.outcome)).toEqual([
      'cancelled',
    ]);
  });

  // ---- TERMINAL STATES ----

  /**
   * The failure mode `status === 'loading'` on an empty in-flight fetch could
   * introduce, asserted directly.
   *
   * Reading a fetch-in-progress as `loading` rather than `unavailable` is right
   * — a prefetch that failed must not greet the user with the dead-end
   * sentence while the remount refetch is still running. But a screen that
   * spins FOREVER shows the reviewer no "Try again" button, and that is the
   * same 2.1(b) rejection with a different screenshot. Every one of these cases
   * asserts where the screen COMES TO REST, not what it passes through.
   */
  describe('terminal states', () => {
    // A stable client, unlike the shared `wrapper`: these cases seed and
    // inspect the cache, which a per-render client would throw away.
    let client: QueryClient;

    function stableWrapper({ children }: { children: ReactNode }) {
      return createElement(QueryClientProvider, { client }, children);
    }

    const seeded = {
      plans: [],
      packagesByProductId: {},
      productsByProductId: {},
      source: 'offering' as const,
    };

    beforeEach(() => {
      client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    });

    it('comes to rest on unavailable, NOT loading, once the retries are spent', async () => {
      mockGetOfferings.mockResolvedValue({ current: null });
      mockGetProducts.mockResolvedValue([]);

      jest.useFakeTimers();
      try {
        const { result } = renderHook(() => usePurchaseOptions(), {
          wrapper: stableWrapper,
        });
        await waitFor(() => expect(result.current.status).toBe('unavailable'), {
          timeout: 30_000,
        });

        // And it STAYS there. A spinner is not a state anyone can act on.
        act(() => {
          jest.advanceTimersByTime(120_000);
        });
        expect(result.current.status).toBe('unavailable');
        // Which is the state that renders the way out — see
        // `purchase-surface.test.tsx`, which asserts the button itself.
        expect(typeof result.current.retry).toBe('function');
      } finally {
        jest.useRealTimers();
      }
    });

    it('retry() is not single-use: loading, then unavailable again, then usable again', async () => {
      mockGetOfferings.mockResolvedValue({ current: null });
      mockGetProducts.mockResolvedValue([]);

      jest.useFakeTimers();
      try {
        const { result } = renderHook(() => usePurchaseOptions(), {
          wrapper: stableWrapper,
        });
        await waitFor(() => expect(result.current.status).toBe('unavailable'), {
          timeout: 30_000,
        });

        act(() => result.current.retry());
        // In flight again — the spinner, not the dead-end sentence.
        expect(result.current.status).toBe('loading');

        await waitFor(() =>
          expect(mockConfigurePurchases).toHaveBeenCalledTimes(2),
        );

        // ...and back to a state with a button on it when it fails again.
        await waitFor(() => expect(result.current.status).toBe('unavailable'), {
          timeout: 30_000,
        });

        // A third press still does something. The button must not wear out.
        act(() => result.current.retry());
        expect(result.current.status).toBe('loading');
        await waitFor(() => expect(result.current.status).toBe('unavailable'), {
          timeout: 30_000,
        });
      } finally {
        jest.useRealTimers();
      }
    });

    /**
     * The case the `isFetching` branch exists for, pinned so it cannot be
     * deleted silently.
     *
     * `usePurchasesBootstrap` prefetches at launch. When that prefetch fails it
     * leaves an ERROR entry under this key, and opening the purchase screen
     * refetches it on mount. Without the branch the screen would open on the
     * dead-end sentence — the exact copy App Review rejected — for as long as
     * that refetch took, having asked the store nothing yet.
     */
    it('shows the spinner, not the dead end, while a failed prefetch refetches', async () => {
      mockGetOfferings.mockRejectedValue(new Error('StoreKit unreachable'));
      await client.prefetchQuery({ ...offeringsQueryOptions(), retry: false });
      expect(client.getQueryState(offeringKeys.current())?.status).toBe('error');

      // The remount refetch hangs, so the assertion is about the state itself
      // and not about winning a race with it.
      mockGetOfferings.mockReturnValue(new Promise(() => {}));

      const { result } = renderHook(() => usePurchaseOptions(), {
        wrapper: stableWrapper,
      });

      await waitFor(() => expect(mockGetOfferings).toHaveBeenCalledTimes(2));
      expect(result.current.status).toBe('loading');
      expect(result.current.plans).toEqual([]);
    });

    it('a cached empty result reads as unavailable, never as a spinner', async () => {
      // Defensive. Nothing writes this shape today — an empty result throws —
      // but `usePurchasesBootstrap` now writes this cache entry at launch, and
      // a build that ever put an empty one there must not park the screen on a
      // spinner with no way out.
      client.setQueryData(offeringKeys.current(), seeded);

      const { result } = renderHook(() => usePurchaseOptions(), {
        wrapper: stableWrapper,
      });

      await waitFor(() => expect(result.current.status).toBe('unavailable'));
      expect(result.current.plans).toEqual([]);
    });

    it('a cached READY result is used as-is, without a spinner', async () => {
      // The other side of the prefetch: the whole point is that the screen has
      // its answer before it is opened.
      client.setQueryData(offeringKeys.current(), {
        ...seeded,
        plans: [
          {
            productId: MONTHLY,
            title: 'LIBERTASIAN Pro',
            duration: '1 month',
            priceString: '₱1,699.00',
          },
        ],
        packagesByProductId: { [MONTHLY]: pkg(MONTHLY) },
      });

      const { result } = renderHook(() => usePurchaseOptions(), {
        wrapper: stableWrapper,
      });

      await waitFor(() => expect(result.current.status).toBe('ready'));
      // Served from the prefetch; the store was never asked again.
      expect(mockGetOfferings).not.toHaveBeenCalled();
    });
  });

  // ---- after the sale: no live buy button for something already owned ----

  describe('completed', () => {
    it('starts false', async () => {
      const { result } = await renderReady();
      expect(result.current.completed).toBe(false);
    });

    it('turns true on a confirmed purchase', async () => {
      post.mockResolvedValue({ status: 'processed' });
      const { result } = await renderReady();

      await act(async () => result.current.purchase(MONTHLY));

      await waitFor(() => expect(result.current.completed).toBe(true));
    });

    it('stays false when the purchase could not be confirmed', async () => {
      mockPurchasePackage.mockResolvedValue({ customerInfo: NOT_ENTITLED });
      post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
      const { result } = await renderReady();

      await act(async () => result.current.purchase(MONTHLY));

      await waitFor(() => expect(result.current.notice).toBe(PURCHASE_FAILED_NOTICE));
      expect(result.current.completed).toBe(false);
    });

    it('turns true on a restore that found an entitlement, not on an empty one', async () => {
      post.mockResolvedValue({ status: 'noop', detail: 'in_sync' });
      const { result } = await renderReady();

      mockRestorePurchases.mockResolvedValueOnce(NOT_ENTITLED);
      await act(async () => result.current.restore());
      await waitFor(() => expect(result.current.notice).toBe(RESTORE_NOTHING_NOTICE));
      expect(result.current.completed).toBe(false);

      await act(async () => result.current.restore());
      await waitFor(() => expect(result.current.completed).toBe(true));
    });
  });

  // ---- returning subscribers: manage or cancel, never buy a second plan ----

  describe('an account that is already paid up', () => {
    const REASON = 'Your Pro plan is already paid for until January 23, 2027.';
    let alert: jest.SpyInstance;

    beforeEach(() => {
      alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    });
    afterEach(() => alert.mockRestore());

    it('stops the purchase before the store sheet and explains why', async () => {
      // Plans are on screen because the cached quotas predate the pass.
      const { result } = await renderReady();
      mockCheckPurchaseIntent.mockResolvedValue({ kind: 'already_paid', reason: REASON });
      get.mockResolvedValue(ENTITLED_QUOTAS);

      await act(async () => result.current.purchase(MONTHLY));

      expect(mockPurchasePackage).not.toHaveBeenCalled();
      expect(alert).toHaveBeenCalledWith(ALREADY_PAID_TITLE, REASON, expect.any(Array));
      // The refreshed account replaces the plans, without a second popup.
      await waitFor(() => expect(result.current.subscriptionOrigin).toBe('elsewhere'));
      expect(result.current.busy).toBe(false);
      expect(alert).toHaveBeenCalledTimes(1);
    });

    it('explains it once when the screen opens', async () => {
      get.mockResolvedValue(ENTITLED_QUOTAS);
      mockCheckPurchaseIntent.mockResolvedValue({ kind: 'already_paid', reason: REASON });
      const { rerender } = renderHook(() => usePurchaseOptions(), { wrapper });

      await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
      rerender(undefined);
      expect(alert).toHaveBeenCalledTimes(1);
    });

    it('shows no popup for a plan the server gives no reason for', async () => {
      // A subscription from the other platform's store.
      get.mockResolvedValue(ENTITLED_QUOTAS);
      const { result } = renderHook(() => usePurchaseOptions(), { wrapper });
      await waitFor(() => expect(result.current.subscriptionOrigin).toBe('elsewhere'));
      await waitFor(() => expect(mockCheckPurchaseIntent).toHaveBeenCalled());
      expect(alert).not.toHaveBeenCalled();
    });

    it('does not ask, or interrupt, a free account that is only looking', async () => {
      await renderReady();
      expect(mockCheckPurchaseIntent).not.toHaveBeenCalled();
      expect(alert).not.toHaveBeenCalled();
    });

    it('charges nothing when the server cannot answer', async () => {
      const { result } = await renderReady();
      mockCheckPurchaseIntent.mockResolvedValue({ kind: 'unknown' });

      await act(async () => result.current.purchase(MONTHLY));

      expect(mockPurchasePackage).not.toHaveBeenCalled();
      expect(result.current.notice).toBe(INTENT_UNKNOWN_NOTICE);
      expect(result.current.busy).toBe(false);
    });
  });

  describe('hasSubscription and manageSubscription', () => {
    const originalOS = Platform.OS;
    afterEach(() => {
      Object.defineProperty(Platform, 'OS', { value: originalOS });
    });

    beforeEach(() => {
      mockOpenStoreAccountPage.mockReset().mockResolvedValue(true);
      mockShowManageSubscriptions.mockReset().mockResolvedValue(undefined);
    });

    it('is false for an account the store says owns nothing', async () => {
      const { result } = await renderReady();
      await waitFor(() => expect(mockGetCustomerInfo).toHaveBeenCalled());
      expect(result.current.hasSubscription).toBe(false);
    });

    it('is true on open when the store reports an active entitlement', async () => {
      mockGetCustomerInfo.mockResolvedValue({
        ...ENTITLED,
        managementURL: 'https://play.google.com/store/account/subscriptions',
      });
      const { result } = await renderReady();
      await waitFor(() => expect(result.current.hasSubscription).toBe(true));
      // Not a fresh purchase: the confirmation copy is not shown for this.
      expect(result.current.completed).toBe(false);
    });

    describe('subscriptionOrigin', () => {
      const PLAY = { entitlements: { active: { edu: { isActive: true, store: 'PLAY_STORE' } } } };
      const APPLE = { entitlements: { active: { pro: { isActive: true, store: 'APP_STORE' } } } };

      it('is this_store for an App Store subscription on iOS', async () => {
        Object.defineProperty(Platform, 'OS', { value: 'ios' });
        mockGetCustomerInfo.mockResolvedValue(APPLE);
        const { result } = await renderReady();
        await waitFor(() => expect(result.current.subscriptionOrigin).toBe('this_store'));
        expect(result.current.hasSubscription).toBe(true);
      });

      it('is elsewhere for a Google Play subscription seen on iOS', async () => {
        // The reported bug: bought on Android, opened Plans on an iPhone, saw
        // a live buy button.
        Object.defineProperty(Platform, 'OS', { value: 'ios' });
        mockGetCustomerInfo.mockResolvedValue(PLAY);
        const { result } = await renderReady();
        await waitFor(() => expect(result.current.subscriptionOrigin).toBe('elsewhere'));
        expect(result.current.hasSubscription).toBe(true);
      });

      it('is elsewhere when only the server says the account is entitled', async () => {
        // A website purchase: RevenueCat knows nothing, /quotas/usage does.
        get.mockResolvedValue(ENTITLED_QUOTAS);
        const { result } = renderHook(() => usePurchaseOptions(), { wrapper });
        await waitFor(() => expect(result.current.subscriptionOrigin).toBe('elsewhere'));
        expect(result.current.hasSubscription).toBe(true);
      });

      it('is null for a free account the store also says owns nothing', async () => {
        const { result } = await renderReady();
        await waitFor(() => expect(mockGetCustomerInfo).toHaveBeenCalled());
        expect(result.current.subscriptionOrigin).toBeNull();
        expect(result.current.hasSubscription).toBe(false);
      });

      it('is this_store after a purchase on this device', async () => {
        post.mockResolvedValue({ status: 'processed' });
        const { result } = await renderReady();
        await act(async () => result.current.purchase(MONTHLY));
        // Bought here, so managed here, whatever the customerInfo carried.
        await waitFor(() => expect(result.current.subscriptionOrigin).toBe('this_store'));
        expect(result.current.hasSubscription).toBe(true);
      });
    });

    it('is true after a confirmed purchase', async () => {
      post.mockResolvedValue({ status: 'processed' });
      const { result } = await renderReady();
      await act(async () => result.current.purchase(MONTHLY));
      await waitFor(() => expect(result.current.hasSubscription).toBe(true));
    });

    it("uses Apple's own sheet on iOS", async () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios' });
      const { result } = await renderReady();

      await act(async () => result.current.manageSubscription());

      await waitFor(() => expect(mockShowManageSubscriptions).toHaveBeenCalled());
      expect(mockOpenStoreAccountPage).not.toHaveBeenCalled();
    });

    it('falls back to the store page if the iOS sheet fails', async () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios' });
      mockShowManageSubscriptions.mockRejectedValue(new Error('unsupported'));
      const { result } = await renderReady();

      await act(async () => result.current.manageSubscription());

      await waitFor(() => expect(mockOpenStoreAccountPage).toHaveBeenCalled());
    });

    it('opens the management URL the store gave on Android', async () => {
      Object.defineProperty(Platform, 'OS', { value: 'android' });
      const url =
        'https://play.google.com/store/account/subscriptions?sku=com.libertasian.pro.monthly&package=com.libertasian.app';
      mockGetCustomerInfo.mockResolvedValue({ ...ENTITLED, managementURL: url });
      const { result } = await renderReady();
      await waitFor(() => expect(result.current.hasSubscription).toBe(true));

      await act(async () => result.current.manageSubscription());

      await waitFor(() => expect(mockOpenStoreAccountPage).toHaveBeenCalledWith(url));
    });

    it('says so, without naming another way to cancel, when nothing could be opened', async () => {
      Object.defineProperty(Platform, 'OS', { value: 'android' });
      mockOpenStoreAccountPage.mockResolvedValue(false);
      const { result } = await renderReady();

      await act(async () => result.current.manageSubscription());

      await waitFor(() => expect(result.current.notice).toBe(MANAGE_FAILED_NOTICE));
      expect(MANAGE_FAILED_NOTICE).not.toMatch(/web|site|email|http/i);
    });
  });
});
