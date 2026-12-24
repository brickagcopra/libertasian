import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

/**
 * Billing Settings Page — recurring-subscription UI.
 * Covers the dunning banner (past_due / grace_period), auto-renew vs.
 * cancel-at-period-end period copy, and the payment-method removal guard.
 * Hooks are mocked so the page renders without a live QueryClient / API.
 */

// Mutable fixtures — reset in beforeEach, varied per test.
type Sub = {
  planCode: string;
  provider?: string;
  status: string;
  billingPeriod: string;
  currentPeriodEnd: string | null;
  seats: number;
  cancelAtPeriodEnd: boolean;
} | null;

type MockPlanInfo = {
  code: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  features: string[];
  highlight: boolean;
};

let mockSubscription: Sub = null;
let mockMethods: Array<Record<string, unknown>> = [];
let mockPlans: MockPlanInfo[] = [];
let mockCheckoutAvailable = true;
let mockPassesOnSale = false;

vi.mock('@/features/billing/hooks/use-subscription', () => ({
  useSubscription: () => ({ data: mockSubscription, isLoading: false }),
  meetsMinimumTier: () => false,
}));

vi.mock('@/features/billing/hooks/use-plans', () => ({
  usePlanInfoList: () => ({ plans: mockPlans, isLoading: false }),
}));

vi.mock('@/features/billing/hooks/use-web-passes', () => ({
  useWebPassAvailability: () => ({ data: mockPassesOnSale }),
}));

const mutation = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false });

vi.mock('@/features/billing/hooks/use-billing', () => ({
  useCheckoutAvailability: () => ({ data: mockCheckoutAvailable, isLoading: false }),
  useCreateCheckout: () => mutation(),
  useCheckoutPreview: () => mutation(),
  useValidateCoupon: () => mutation(),
  useEligiblePromotions: () => mutation(),
  useCancelSubscription: () => mutation(),
  usePaymentMethods: () => ({ data: mockMethods, isLoading: false, error: null }),
  useSetDefaultPaymentMethod: () => mutation(),
  useDeletePaymentMethod: () => mutation(),
  useInvoices: () => ({
    data: { data: [], meta: { hasNext: false } },
    isLoading: false,
    error: null,
  }),
}));

import BillingPage from './page';

const activeSub: NonNullable<Sub> = {
  planCode: 'pro',
  status: 'active',
  billingPeriod: 'monthly',
  currentPeriodEnd: '2026-07-15T00:00:00Z',
  seats: 1,
  cancelAtPeriodEnd: false,
};

const cardMethod = {
  id: 'pm-1',
  type: 'card',
  brand: 'visa',
  last4: '4242',
  expiryMonth: 12,
  expiryYear: 2029,
  billingEmail: null,
  isDefault: true,
  isActive: true,
  createdAt: '2026-06-01T00:00:00Z',
};

const bannerText = /process your latest payment/i;

describe('BillingPage — recurring subscription UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSubscription = null;
    mockMethods = [];
    mockPlans = [];
    mockCheckoutAvailable = true;
    mockPassesOnSale = false;
    window.history.replaceState(null, '', '/settings/billing');
  });

  describe('dunning banner', () => {
    it('shows the dunning banner when status is past_due', () => {
      mockSubscription = { ...activeSub, status: 'past_due' };
      render(<BillingPage />);
      expect(screen.getByText(bannerText)).toBeInTheDocument();
    });

    it('shows the dunning banner when status is grace_period', () => {
      mockSubscription = { ...activeSub, status: 'grace_period' };
      render(<BillingPage />);
      expect(screen.getByText(bannerText)).toBeInTheDocument();
    });

    it('hides the dunning banner when status is active', () => {
      mockSubscription = { ...activeSub };
      render(<BillingPage />);
      expect(screen.queryByText(bannerText)).not.toBeInTheDocument();
    });

    it('still renders the plan card (not "no subscription") while past_due', () => {
      mockSubscription = { ...activeSub, status: 'past_due' };
      render(<BillingPage />);
      // Plan name + a dunning badge render alongside the banner.
      expect(screen.getByText('Pro')).toBeInTheDocument();
      expect(screen.getByText('Past due')).toBeInTheDocument();
    });
  });

  describe('period-end copy', () => {
    it('shows auto-renew copy for an active, non-cancelling subscription', () => {
      mockSubscription = { ...activeSub };
      render(<BillingPage />);
      expect(screen.getByText(/renews automatically on/i)).toBeInTheDocument();
      expect(screen.queryByText(/won.t renew/i)).not.toBeInTheDocument();
    });

    it('switches to end-of-access copy when cancelAtPeriodEnd is set', () => {
      mockSubscription = { ...activeSub, cancelAtPeriodEnd: true };
      render(<BillingPage />);
      expect(screen.getByText(/won.t renew/i)).toBeInTheDocument();
      expect(screen.getByText(/subscribe again/i)).toBeInTheDocument();
      expect(screen.queryByText(/renews automatically on/i)).not.toBeInTheDocument();
    });
  });

  // A pass is stored as status 'cancelling' + cancelAtPeriodEnd, but it is a
  // one-time purchase: nothing was cancelled and nothing recurs.
  describe('prepaid website pass', () => {
    const pass: NonNullable<Sub> = {
      ...activeSub,
      planCode: 'edu',
      provider: 'paypal',
      status: 'cancelling',
      cancelAtPeriodEnd: true,
      // 17:00Z is already the next day in Manila.
      currentPeriodEnd: '2027-01-22T17:00:00Z',
    };

    beforeEach(() => {
      mockSubscription = pass;
      mockCheckoutAvailable = false;
    });

    it('describes a one-time pass, not a cancelled subscription', () => {
      render(<BillingPage />);
      expect(screen.getByText('Active')).toBeInTheDocument();
      expect(screen.getByText(/30-day website pass, paid once/i)).toBeInTheDocument();
      expect(screen.getByText(/active until january 23, 2027.*does not renew/i)).toBeInTheDocument();
      expect(screen.queryByText(/cancels at period end/i)).not.toBeInTheDocument();
      expect(screen.queryByText('cancelling')).not.toBeInTheDocument();
      expect(screen.queryByText(/billed monthly/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/auto-renew/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
    });

    it('shows the annual pass length', () => {
      mockSubscription = { ...pass, billingPeriod: 'annual' };
      render(<BillingPage />);
      expect(screen.getByText(/365-day website pass/i)).toBeInTheDocument();
    });

    it('warns against buying a second plan before the pass ends', () => {
      render(<BillingPage />);
      expect(screen.getByText(/wait until it ends/i)).toBeInTheDocument();
      expect(screen.queryByText(/to upgrade, subscribe in the app/i)).not.toBeInTheDocument();
    });

    it('keeps the cancelled wording for a store subscription', () => {
      mockSubscription = { ...pass, provider: 'app_store' };
      render(<BillingPage />);
      expect(screen.getByText(/cancels at period end/i)).toBeInTheDocument();
      expect(screen.getByText(/billed monthly/i)).toBeInTheDocument();
    });

    it('offers passes to free accounts only while they are on sale', () => {
      mockSubscription = null;
      mockPassesOnSale = true;
      render(<BillingPage />);
      expect(screen.getByText(/buy a prepaid pass/i)).toBeInTheDocument();
      expect(screen.queryByText(/plans are purchased in the libertasian app/i)).not.toBeInTheDocument();
    });
  });

  describe('payment method removal guard', () => {
    it('disables Remove for the method backing an active subscription', () => {
      mockSubscription = { ...activeSub };
      mockMethods = [cardMethod];
      render(<BillingPage />);
      expect(screen.getByRole('button', { name: /remove/i })).toBeDisabled();
    });

    it('renders the card method label cleanly', () => {
      mockSubscription = { ...activeSub };
      mockMethods = [cardMethod];
      render(<BillingPage />);
      expect(screen.getByText(/visa ending in 4242/i)).toBeInTheDocument();
    });

    it('renders an e-wallet method label cleanly', () => {
      mockSubscription = { ...activeSub };
      mockMethods = [
        { ...cardMethod, type: 'gcash', brand: null, last4: null, expiryMonth: null, expiryYear: null },
      ];
      render(<BillingPage />);
      expect(screen.getByText('GCash')).toBeInTheDocument();
    });
  });

  // No live payment gateway: the API refuses checkout (WEB_CHECKOUT_ENABLED
  // off) and the page must not offer one.
  describe('web checkout unavailable', () => {
    beforeEach(() => {
      mockCheckoutAvailable = false;
    });

    it('hides Upgrade and points to the mobile apps', () => {
      render(<BillingPage />);
      expect(screen.queryByRole('button', { name: /^upgrade$/i })).not.toBeInTheDocument();
      expect(screen.getByText(/plans are purchased in the libertasian app/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Android' })).toHaveAttribute(
        'href',
        'https://play.google.com/store/apps/details?id=com.libertasian.app',
      );
      expect(screen.getByRole('link', { name: 'iOS' })).toHaveAttribute(
        'href',
        'https://apps.apple.com/app/id6788971669',
      );
    });

    it('does not auto-open the plan picker from a ?plan= deep link', () => {
      window.history.replaceState(null, '', '/settings/billing?plan=pro');
      render(<BillingPage />);
      expect(screen.queryByText('Choose a Plan')).not.toBeInTheDocument();
    });

    it('still lets a paid subscriber cancel', () => {
      mockSubscription = { ...activeSub };
      render(<BillingPage />);
      expect(screen.getByRole('button', { name: /^cancel$/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /change plan/i })).not.toBeInTheDocument();
    });
  });

  // Deep-link support: /settings/billing?plan=<code> is the pricing-page CTA
  // target for signed-in users. It must auto-open the Choose-a-Plan dialog
  // with that plan preselected; unknown codes open the dialog unselected.
  describe('?plan= deep link', () => {
    const mkPlan = (code: string, name: string, monthlyPrice: number): MockPlanInfo => ({
      code,
      name,
      monthlyPrice,
      annualPrice: monthlyPrice * 10,
      features: [`${name} feature`],
      highlight: code === 'pro',
    });

    beforeEach(() => {
      // Free-tier user (null subscription) with the full plan catalog available
      mockPlans = [
        mkPlan('free', 'Free', 0),
        mkPlan('edu', 'Edu', 299),
        mkPlan('pro', 'Pro', 999),
        mkPlan('team', 'Team', 1499),
        mkPlan('enterprise', 'Enterprise', 4999),
      ];
    });

    it('auto-opens the dialog with the URL plan preselected', async () => {
      window.history.replaceState(null, '', '/settings/billing?plan=pro');

      render(<BillingPage />);

      expect(await screen.findByText('Choose a Plan')).toBeInTheDocument();
      // A preselected plan reveals the checkout phase (payment CTA visible)
      expect(
        await screen.findByRole('button', { name: /proceed to payment/i }),
      ).toBeInTheDocument();
    });

    it('opens the dialog unselected for an unknown plan code', async () => {
      window.history.replaceState(null, '', '/settings/billing?plan=not-a-plan');

      render(<BillingPage />);

      expect(await screen.findByText('Choose a Plan')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /proceed to payment/i }),
      ).not.toBeInTheDocument();
    });

    it('renders the accessible dialog description when the dialog opens', async () => {
      window.history.replaceState(null, '', '/settings/billing?plan=pro');

      render(<BillingPage />);

      expect(await screen.findByText('Choose a Plan')).toBeInTheDocument();
      expect(
        screen.getByText(/select a plan and billing period, then proceed to payment/i),
      ).toBeInTheDocument();
    });

    it('does not auto-open the dialog when no plan param is present', async () => {
      render(<BillingPage />);

      // Page renders normally...
      expect(await screen.findByText('Current Plan')).toBeInTheDocument();
      // ...but the dialog stays closed
      expect(screen.queryByText('Choose a Plan')).not.toBeInTheDocument();
    });
  });
});
