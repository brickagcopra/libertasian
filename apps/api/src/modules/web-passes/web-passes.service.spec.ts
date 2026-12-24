import { ConflictException, HttpException } from '@nestjs/common';

import { SubscriptionAction } from '../subscriptions/subscription-state-machine';
import { fromPaypalAmount, parseCapture, toPaypalAmount, type PaypalCapture } from './paypal.client';
import { getWebPassProduct } from './web-pass-catalog';
import { WebPassesService } from './web-passes.service';

const ORG = '11111111-1111-4111-8111-111111111111';
const USER = '22222222-2222-4222-8222-222222222222';
const PAYMENT_ID = '33333333-3333-4333-8333-333333333333';
const ORDER = '5O190127TN364715T';

type Row = Record<string, unknown>;

function makePayment(over: Row = {}): Row {
  return {
    id: PAYMENT_ID,
    organizationId: ORG,
    provider: 'paypal',
    providerInvoiceId: ORDER,
    amount: 199000,
    currency: 'PHP',
    status: 'pending',
    subscriptionId: null,
    metadata: { kind: 'web_pass', plan: 'pro', period: 'monthly', durationDays: 30, paypalEnv: 'sandbox', buyerUserId: USER },
    ...over,
  };
}

function completedCapture(over: Partial<PaypalCapture> = {}): PaypalCapture {
  return {
    orderId: ORDER,
    orderStatus: 'COMPLETED',
    captureId: 'CAP123',
    captureStatus: 'COMPLETED',
    amountMinor: 199000,
    currency: 'PHP',
    customId: ORG,
    invoiceId: PAYMENT_ID,
    ...over,
  };
}

function setup(opts: { config?: Row; payment?: Row | null; paidPlan?: Row | null; unfinishedGrant?: Row } = {}) {
  const config: Row = {
    WEB_PASS_CHECKOUT_ENABLED: true,
    NODE_ENV: 'test',
    APP_URL: 'https://libertasian.com',
    ...opts.config,
  };
  let payment = opts.payment === undefined ? makePayment() : opts.payment;

  const prisma = {
    payment: {
      create: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockImplementation(({ data }: { data: Row }) => {
        payment = { ...(payment ?? {}), ...data };
        return Promise.resolve(payment);
      }),
      updateMany: jest.fn().mockImplementation(({ where, data }: { where: Row; data: Row }) => {
        const allowed = (where['status'] as { in?: string[] } | string | undefined) ?? undefined;
        const status = payment?.['status'] as string;
        const ok =
          payment &&
          (allowed === undefined ||
            (typeof allowed === 'string' ? allowed === status : (allowed.in ?? []).includes(status)));
        if (ok) payment = { ...payment, ...data };
        return Promise.resolve({ count: ok ? 1 : 0 });
      }),
      findFirst: jest.fn().mockImplementation(() => Promise.resolve(payment)),
      findUnique: jest.fn().mockImplementation(() => Promise.resolve(payment)),
    },
    subscription: {
      findFirst: jest.fn().mockResolvedValue(opts.paidPlan ?? null),
      // By id: the granted pass. By providerSubscriptionId: an earlier, unfinished grant.
      findUnique: jest.fn().mockImplementation(({ where }: { where: Row }) =>
        Promise.resolve(
          where['id']
            ? { id: 'sub-1', status: 'cancelling', currentPeriodEnd: new Date('2027-01-22') }
            : (opts.unfinishedGrant ?? null),
        ),
      ),
      create: jest.fn().mockImplementation(({ data }: { data: Row }) => Promise.resolve({ id: 'sub-1', ...data })),
    },
  };
  const paypal = {
    environment: 'sandbox',
    isConfigured: jest.fn().mockReturnValue(true),
    createOrder: jest.fn().mockResolvedValue({ id: ORDER, status: 'PAYER_ACTION_REQUIRED', approveUrl: 'https://www.sandbox.paypal.com/checkoutnow?token=' + ORDER }),
    captureOrder: jest.fn().mockResolvedValue(completedCapture()),
  };
  const configService = { get: jest.fn((k: string) => config[k]) };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  const subscriptions = {
    getDefaultEntitlements: jest.fn().mockReturnValue({}),
    hasAccessibleSubscription: jest.fn().mockResolvedValue(false),
  };
  const lifecycle = { executeTransition: jest.fn().mockResolvedValue({ success: true }) };
  const entitlements = { invalidateEntitlementCache: jest.fn().mockResolvedValue(undefined) };

  const service = new WebPassesService(
    prisma as never,
    paypal as never,
    configService as never,
    audit as never,
    subscriptions as never,
    lifecycle as never,
    entitlements as never,
  );
  return { service, prisma, paypal, lifecycle, audit, entitlements, getPayment: () => payment };
}

describe('web pass catalog and amounts', () => {
  it('prices passes in centavos at the App Store price', () => {
    expect(getWebPassProduct('pro', 'monthly').amountMinor).toBe(199000);
    expect(getWebPassProduct('edu', 'annual')).toMatchObject({ amountMinor: 499000, durationDays: 365 });
  });

  it('converts amounts to and from PayPal decimals', () => {
    expect(toPaypalAmount(199000)).toBe('1990.00');
    expect(fromPaypalAmount('1990.00')).toBe(199000);
    expect(fromPaypalAmount('abc')).toBeNull();
  });

  it('reads the first capture out of an order body', () => {
    const parsed = parseCapture({
      id: ORDER,
      status: 'COMPLETED',
      purchase_units: [
        {
          custom_id: ORG,
          payments: { captures: [{ id: 'CAP1', status: 'COMPLETED', amount: { value: '499.00', currency_code: 'PHP' }, invoice_id: PAYMENT_ID }] },
        },
      ],
    });
    expect(parsed).toMatchObject({ captureId: 'CAP1', captureStatus: 'COMPLETED', amountMinor: 49900, currency: 'PHP', customId: ORG, invoiceId: PAYMENT_ID });
  });
});

describe('WebPassesService.createOrder', () => {
  it('refuses while WEB_PASS_CHECKOUT_ENABLED is off', async () => {
    const { service, paypal } = setup({ config: { WEB_PASS_CHECKOUT_ENABLED: false } });
    await expect(service.createOrder(ORG, USER, 'pro', 'monthly')).rejects.toBeInstanceOf(HttpException);
    expect(paypal.createOrder).not.toHaveBeenCalled();
  });

  it('refuses a sandbox PayPal in production', async () => {
    const { service } = setup({ config: { NODE_ENV: 'production' } });
    expect(service.isCheckoutAvailable()).toBe(false);
  });

  it('refuses when the org already has a paid plan', async () => {
    const { service, paypal } = setup({ paidPlan: { id: 'x', planCode: 'pro' } });
    await expect(service.createOrder(ORG, USER, 'edu', 'monthly')).rejects.toBeInstanceOf(ConflictException);
    expect(paypal.createOrder).not.toHaveBeenCalled();
  });

  it('creates the order at the catalog price and returns the approval URL', async () => {
    const { service, paypal, prisma } = setup({ payment: null });
    const result = await service.createOrder(ORG, USER, 'pro', 'annual');
    expect(result.orderId).toBe(ORDER);
    expect(result.approveUrl).toContain('paypal.com');
    expect(paypal.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor: 1999000, currency: 'PHP', customId: ORG, returnUrl: 'https://libertasian.com/checkout/paypal/return' }),
    );
    expect(prisma.payment.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ provider: 'paypal', amount: 1999000, status: 'pending' }) }),
    );
  });
});

describe('WebPassesService.captureOrder', () => {
  it('grants the pass after a completed capture for the exact amount', async () => {
    const { service, lifecycle, prisma, entitlements, getPayment } = setup();
    const result = await service.captureOrder(ORG, USER, ORDER);

    expect(result.status).toBe('granted');
    expect(getPayment()?.['status']).toBe('succeeded');
    expect(prisma.subscription.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ planCode: 'pro', provider: 'paypal', providerSubscriptionId: `paypal_pass:${ORDER}` }) }),
    );
    const actions = lifecycle.executeTransition.mock.calls.map((c: [{ action: string }]) => c[0].action);
    expect(actions).toEqual([SubscriptionAction.ACTIVATE, SubscriptionAction.REQUEST_CANCEL]);
    expect(entitlements.invalidateEntitlementCache).toHaveBeenCalledWith(ORG);
  });

  it('refuses a capture for the wrong amount and grants nothing', async () => {
    const { service, paypal, prisma, getPayment } = setup();
    paypal.captureOrder.mockResolvedValue(completedCapture({ amountMinor: 100 }));
    await expect(service.captureOrder(ORG, USER, ORDER)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.subscription.create).not.toHaveBeenCalled();
    expect(getPayment()?.['status']).toBe('failed');
  });

  it('does not grant twice when the payment already succeeded', async () => {
    const { service, paypal, prisma } = setup({ payment: makePayment({ status: 'succeeded', subscriptionId: 'sub-1' }) });
    const result = await service.captureOrder(ORG, USER, ORDER);
    expect(result.status).toBe('granted');
    expect(paypal.captureOrder).not.toHaveBeenCalled();
    expect(prisma.subscription.create).not.toHaveBeenCalled();
  });

  it('reports pending without granting when PayPal is still clearing', async () => {
    const { service, paypal, prisma, getPayment } = setup();
    paypal.captureOrder.mockResolvedValue(completedCapture({ captureStatus: 'PENDING' }));
    const result = await service.captureOrder(ORG, USER, ORDER);
    expect(result.status).toBe('pending');
    expect(getPayment()?.['status']).toBe('processing');
    expect(prisma.subscription.create).not.toHaveBeenCalled();
  });
});

describe('WebPassesService.handleWebhookEvent', () => {
  const completedEvent = {
    event_type: 'PAYMENT.CAPTURE.COMPLETED',
    resource: {
      id: 'CAP123',
      status: 'COMPLETED',
      amount: { value: '1990.00', currency_code: 'PHP' },
      custom_id: ORG,
      invoice_id: PAYMENT_ID,
      supplementary_data: { related_ids: { order_id: ORDER } },
    },
  };

  it('grants the pass from PAYMENT.CAPTURE.COMPLETED', async () => {
    const { service, prisma } = setup();
    await expect(service.handleWebhookEvent(completedEvent)).resolves.toBe('granted');
    expect(prisma.subscription.create).toHaveBeenCalledTimes(1);
  });

  it('throws when the grant fails, so PayPal delivers again', async () => {
    const { service, lifecycle, getPayment } = setup();
    lifecycle.executeTransition.mockRejectedValueOnce(new Error('db down'));
    await expect(service.handleWebhookEvent(completedEvent)).rejects.toMatchObject({ status: 502 });
    expect(getPayment()?.['status']).toBe('processing');
  });

  it.each([
    ['provisioning', [SubscriptionAction.ACTIVATE, SubscriptionAction.REQUEST_CANCEL]],
    ['active', [SubscriptionAction.REQUEST_CANCEL]],
    ['cancelling', []],
  ])('resumes an unfinished grant left in %s', async (status, expected) => {
    const end = new Date('2027-01-22');
    const { service, prisma, lifecycle, getPayment } = setup({
      payment: makePayment({ status: 'processing', subscriptionId: 'sub-1' }),
      unfinishedGrant: { id: 'sub-1', status, currentPeriodEnd: end },
    });
    await expect(service.handleWebhookEvent(completedEvent)).resolves.toBe('granted');
    expect(prisma.subscription.create).not.toHaveBeenCalled();
    expect(lifecycle.executeTransition.mock.calls.map((c: [{ action: string }]) => c[0].action)).toEqual(expected);
    expect(getPayment()?.['status']).toBe('succeeded');
  });

  it('acknowledges a mismatched payment without granting', async () => {
    const { service, prisma } = setup();
    const event = {
      ...completedEvent,
      resource: { ...completedEvent.resource, amount: { value: '1.00', currency_code: 'PHP' } },
    };
    await expect(service.handleWebhookEvent(event)).resolves.toBe('rejected');
    expect(prisma.subscription.create).not.toHaveBeenCalled();
  });

  it('ignores a repeat delivery after the grant', async () => {
    const { service, prisma } = setup({ payment: makePayment({ status: 'succeeded' }) });
    await expect(service.handleWebhookEvent(completedEvent)).resolves.toBe('already_granted');
    expect(prisma.subscription.create).not.toHaveBeenCalled();
  });

  it('revokes the pass on a full refund', async () => {
    const { service, lifecycle, getPayment } = setup({ payment: makePayment({ status: 'succeeded', subscriptionId: 'sub-1' }) });
    const outcome = await service.handleWebhookEvent({
      event_type: 'PAYMENT.CAPTURE.REFUNDED',
      resource: { id: 'REF1', amount: { value: '1990.00', currency_code: 'PHP' }, invoice_id: PAYMENT_ID },
    });
    expect(outcome).toBe('refunded');
    expect(getPayment()?.['status']).toBe('refunded');
    expect(lifecycle.executeTransition).toHaveBeenCalledWith(
      expect.objectContaining({ action: SubscriptionAction.CANCEL_IMMEDIATELY }),
    );
  });

  it('ignores events it does not handle', async () => {
    const { service } = setup();
    await expect(service.handleWebhookEvent({ event_type: 'CHECKOUT.ORDER.APPROVED', resource: {} })).resolves.toBe('ignored');
  });
});
