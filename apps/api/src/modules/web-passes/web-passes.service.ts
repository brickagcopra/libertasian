import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EntitlementService } from '../subscriptions/entitlement.service';
import { SubscriptionLifecycleService } from '../subscriptions/subscription-lifecycle.service';
import {
  ACCESSIBLE_STATE_VALUES,
  SubscriptionAction,
  SubscriptionState,
} from '../subscriptions/subscription-state-machine';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { PaypalApiError, PaypalClient, type PaypalCapture } from './paypal.client';
import {
  getWebPassProduct,
  isWebPassPeriod,
  isWebPassPlan,
  WEB_PASS_CURRENCY,
  type WebPassPeriod,
  type WebPassPlan,
} from './web-pass-catalog';

/** `subscriptions.provider` / `payments.provider` value for website passes. */
export const WEB_PASS_PROVIDER = 'paypal';
export const WEB_PASS_UNAVAILABLE_CODE = 'web_pass_checkout_unavailable';
export const WEB_PASS_ALREADY_ACTIVE_CODE = 'plan_already_active';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Payment metadata written for every website pass. */
interface WebPassMetadata {
  kind: 'web_pass';
  plan: WebPassPlan;
  period: WebPassPeriod;
  durationDays: number;
  paypalEnv: string;
  buyerUserId: string;
  captureId?: string;
  [key: string]: unknown;
}

export interface WebPassOrderResult {
  orderId: string;
  approveUrl: string;
}

export interface WebPassCaptureResult {
  /** granted: the pass is active. pending: PayPal is still clearing the payment. */
  status: 'granted' | 'pending';
  plan: WebPassPlan;
  period: WebPassPeriod;
  expiresAt: string | null;
}

type PassPayment = Prisma.PaymentGetPayload<object>;

/**
 * Website prepaid passes paid through PayPal.
 *
 * One payment buys `durationDays` of Edu or Pro. Nothing renews: the pass is
 * created as a subscription that is ACTIVATED and then immediately set to end
 * at its period end (REQUEST_CANCEL), so the existing lifecycle processor
 * expires it, falls the org back to Free and sends the expiry email.
 *
 * Money first, access second: access is granted only after PayPal reports a
 * COMPLETED capture for exactly the catalog amount, to our organization. The
 * grant is idempotent: the capture endpoint (buyer's browser) and the PayPal
 * webhook can both arrive, in either order, and only one grants.
 */
@Injectable()
export class WebPassesService {
  private readonly logger = new Logger(WebPassesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly paypal: PaypalClient,
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
    private readonly subscriptionsService: SubscriptionsService,
    private readonly lifecycleService: SubscriptionLifecycleService,
    private readonly entitlementService: EntitlementService,
  ) {}

  /** Whether a NEW pass order may be started right now. */
  isCheckoutAvailable(): boolean {
    if (this.config.get<boolean | string>('WEB_PASS_CHECKOUT_ENABLED') !== true) return false;
    if (!this.paypal.isConfigured()) return false;
    // A sandbox payment collects no money. In production it must never be
    // able to start, or a test checkout would hand out a paid plan.
    if (this.config.get<string>('NODE_ENV') === 'production' && this.paypal.environment !== 'live') {
      return false;
    }
    return true;
  }

  async createOrder(
    organizationId: string,
    userId: string,
    plan: unknown,
    period: unknown,
  ): Promise<WebPassOrderResult> {
    if (!isWebPassPlan(plan) || !isWebPassPeriod(period)) {
      throw new BadRequestException('Unknown plan or period');
    }
    if (!this.isCheckoutAvailable()) {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: WEB_PASS_UNAVAILABLE_CODE,
          message: 'Website payment is not open yet. Plans can be bought in the LIBERTASIAN app.',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    await this.assertNoPaidPlan(organizationId);

    const product = getWebPassProduct(plan, period);
    const paymentId = randomUUID();
    const metadata: WebPassMetadata = {
      kind: 'web_pass',
      plan,
      period,
      durationDays: product.durationDays,
      paypalEnv: this.paypal.environment,
      buyerUserId: userId,
    };

    // The row exists before PayPal is called so its id can be PayPal's
    // idempotency key; the placeholder invoice id is replaced with the order id.
    await this.prisma.payment.create({
      data: {
        id: paymentId,
        organizationId,
        provider: WEB_PASS_PROVIDER,
        providerInvoiceId: `pending:${paymentId}`,
        amount: product.amountMinor,
        currency: product.currency,
        status: 'pending',
        paymentType: 'one_time',
        description: product.description,
        metadata: metadata as unknown as Prisma.InputJsonValue,
      },
    });

    const appUrl = (this.config.get<string>('APP_URL') ?? 'https://libertasian.com').replace(/\/$/, '');
    let order;
    try {
      order = await this.paypal.createOrder({
        referenceId: paymentId,
        customId: organizationId,
        description: product.description,
        amountMinor: product.amountMinor,
        currency: product.currency,
        returnUrl: `${appUrl}/checkout/paypal/return`,
        cancelUrl: `${appUrl}/checkout?plan=${plan}&period=${period}&cancelled=1`,
      });
    } catch (err) {
      await this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'failed', failedAt: new Date(), failureReason: 'order_create_failed' },
      });
      this.logger.error(`PayPal order creation failed for payment ${paymentId}: ${String(err)}`);
      throw new HttpException(
        { statusCode: HttpStatus.BAD_GATEWAY, message: 'PayPal could not start the payment. Please try again.' },
        HttpStatus.BAD_GATEWAY,
      );
    }

    if (!order.id || !order.approveUrl) {
      await this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'failed', failedAt: new Date(), failureReason: 'order_missing_approve_url' },
      });
      throw new HttpException(
        { statusCode: HttpStatus.BAD_GATEWAY, message: 'PayPal could not start the payment. Please try again.' },
        HttpStatus.BAD_GATEWAY,
      );
    }

    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { providerInvoiceId: order.id },
    });
    await this.auditService.log({
      organizationId,
      actorUserId: userId,
      actorType: 'user',
      action: 'billing.web_pass.order_created',
      entityType: 'payment',
      entityId: paymentId,
      metadata: { orderId: order.id, plan, period, amount: product.amountMinor },
    });

    return { orderId: order.id, approveUrl: order.approveUrl };
  }

  /**
   * Called when PayPal sends the buyer back. Takes the money and grants the
   * pass. Safe to call repeatedly (reload, second tab, webhook got there first).
   */
  async captureOrder(
    organizationId: string,
    userId: string,
    orderId: string,
  ): Promise<WebPassCaptureResult> {
    const payment = await this.prisma.payment.findFirst({
      where: { providerInvoiceId: orderId, provider: WEB_PASS_PROVIDER, organizationId },
    });
    if (!payment) throw new NotFoundException('Order not found');
    const meta = this.readMetadata(payment);

    if (payment.status === 'succeeded') {
      return this.grantedResult(payment, meta);
    }
    if (payment.status === 'failed' || payment.status === 'refunded') {
      throw new ConflictException('This payment did not go through. Please start a new checkout.');
    }

    let capture: PaypalCapture;
    try {
      capture = await this.paypal.captureOrder(orderId);
    } catch (err) {
      if (err instanceof PaypalApiError && err.status === 422) {
        // Declined card, payer not approved yet, or similar: nothing was taken.
        await this.markFailed(payment.id, `capture_${err.code ?? 'unprocessable'}`);
        throw new HttpException(
          { statusCode: HttpStatus.PAYMENT_REQUIRED, message: 'PayPal did not complete the payment. Nothing was charged.' },
          HttpStatus.PAYMENT_REQUIRED,
        );
      }
      this.logger.error(`PayPal capture failed for order ${orderId}: ${String(err)}`);
      throw new HttpException(
        { statusCode: HttpStatus.BAD_GATEWAY, message: 'Could not confirm the payment with PayPal. Please refresh in a minute.' },
        HttpStatus.BAD_GATEWAY,
      );
    }

    return this.applyCapture(payment, meta, capture, { actorUserId: userId, source: 'return' });
  }

  /** Handle a verified PayPal webhook event. Throws only when PayPal should deliver it again. */
  async handleWebhookEvent(event: Record<string, unknown>): Promise<string> {
    const type = typeof event['event_type'] === 'string' ? event['event_type'] : '';
    const resource = (typeof event['resource'] === 'object' && event['resource'] !== null
      ? event['resource']
      : {}) as Record<string, unknown>;

    switch (type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
      case 'PAYMENT.CAPTURE.PENDING':
      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.DECLINED': {
        const payment = await this.findPaymentForResource(resource);
        if (!payment) return 'unmatched';
        const capture = captureFromResource(resource);
        if (payment.status === 'succeeded') return 'already_granted';
        const result = await this.applyCapture(payment, this.readMetadata(payment), capture, {
          source: 'webhook',
        }).catch((err: unknown) => {
          // Only a final refusal is acknowledged. Anything else (database down,
          // grant failed) must reach PayPal as a 5xx so it delivers again.
          if (!isFinalRefusal(err)) throw err;
          this.logger.warn(`Webhook capture for payment ${payment.id} not applied: ${String(err)}`);
          return null;
        });
        return result ? result.status : 'rejected';
      }
      case 'PAYMENT.CAPTURE.REFUNDED':
      case 'PAYMENT.CAPTURE.REVERSED':
        return this.handleRefund(type, resource);
      default:
        return 'ignored';
    }
  }

  // ---- grant ----

  private async applyCapture(
    payment: PassPayment,
    meta: WebPassMetadata,
    capture: PaypalCapture,
    ctx: { actorUserId?: string; source: 'return' | 'webhook' },
  ): Promise<WebPassCaptureResult> {
    const status = capture.captureStatus;

    if (status === 'PENDING') {
      await this.prisma.payment.updateMany({
        where: { id: payment.id, status: 'pending' },
        data: { status: 'processing' },
      });
      return { status: 'pending', plan: meta.plan, period: meta.period, expiresAt: null };
    }

    if (status !== 'COMPLETED') {
      await this.markFailed(payment.id, `capture_status_${status ?? 'missing'}`);
      throw new HttpException(
        { statusCode: HttpStatus.PAYMENT_REQUIRED, message: 'PayPal did not complete the payment. Nothing was charged.' },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    // The money must be exactly what we asked for, in pesos, for this org.
    const mismatch =
      capture.amountMinor !== payment.amount ||
      capture.currency !== WEB_PASS_CURRENCY ||
      (capture.customId !== null && capture.customId !== payment.organizationId);
    if (mismatch) {
      await this.auditService.log({
        organizationId: payment.organizationId,
        actorType: 'system',
        action: 'billing.web_pass.capture_mismatch',
        entityType: 'payment',
        entityId: payment.id,
        metadata: {
          expectedAmount: payment.amount,
          capturedAmount: capture.amountMinor,
          capturedCurrency: capture.currency,
          customIdMatches: capture.customId === payment.organizationId,
          captureId: capture.captureId,
        },
      });
      await this.markFailed(payment.id, 'capture_mismatch');
      throw new ConflictException('The payment did not match this order. Contact support.');
    }

    // Claim the grant. Exactly one caller moves the row to `succeeded`.
    const claimed = await this.prisma.payment.updateMany({
      where: { id: payment.id, status: { in: ['pending', 'processing'] } },
      data: {
        status: 'succeeded',
        paidAt: new Date(),
        metadata: { ...meta, captureId: capture.captureId } as unknown as Prisma.InputJsonValue,
      },
    });
    if (claimed.count === 0) {
      const fresh = await this.prisma.payment.findUnique({ where: { id: payment.id } });
      if (fresh?.status === 'succeeded') return this.grantedResult(fresh, this.readMetadata(fresh));
      throw new ConflictException('This payment did not go through. Please start a new checkout.');
    }

    try {
      const expiresAt = await this.grantPass(payment, meta, capture, ctx);
      return { status: 'granted', plan: meta.plan, period: meta.period, expiresAt: expiresAt.toISOString() };
    } catch (err) {
      // Money taken, access not granted: put the row back so the webhook
      // redelivery (or a reload of the return page) retries the grant.
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'processing', paidAt: null },
      });
      this.logger.error(`Grant failed for paid web pass ${payment.id}: ${String(err)}`);
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          message: 'Your payment was received but the plan is not active yet. Please refresh in a minute.',
        },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * Create and activate the pass. Resumes a half-finished earlier attempt: the
   * subscription row is unique per order, so a retry picks up the existing row
   * and runs only the transitions it still needs.
   */
  private async grantPass(
    payment: PassPayment,
    meta: WebPassMetadata,
    capture: PaypalCapture,
    ctx: { actorUserId?: string; source: 'return' | 'webhook' },
  ): Promise<Date> {
    const orderId = payment.providerInvoiceId;
    const providerSubscriptionId = `paypal_pass:${orderId}`;
    const start = new Date();
    const newEnd = new Date(start.getTime() + meta.durationDays * DAY_MS);

    const existing = await this.prisma.subscription.findUnique({ where: { providerSubscriptionId } });
    const subscription = existing ?? (await this.prisma.subscription.create({
      data: {
        organizationId: payment.organizationId,
        planCode: meta.plan,
        // Not accessible until the ACTIVATE transition below succeeds.
        status: SubscriptionState.PROVISIONING,
        billingPeriod: meta.period,
        seats: 1,
        provider: WEB_PASS_PROVIDER,
        // Set so the lifecycle engine never schedules a free internal renewal.
        providerSubscriptionId,
        currentPeriodStart: start,
        currentPeriodEnd: newEnd,
        entitlementsJson: this.subscriptionsService.getDefaultEntitlements(
          meta.plan,
        ) as unknown as Prisma.InputJsonValue,
      },
    }));
    const end = subscription.currentPeriodEnd ?? newEnd;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { subscriptionId: subscription.id },
    });

    const auditMeta = { orderId, captureId: capture.captureId, source: ctx.source };
    if (subscription.status === SubscriptionState.PROVISIONING) {
      await this.lifecycleService.executeTransition({
        subscriptionId: subscription.id,
        action: SubscriptionAction.ACTIVATE,
        actorType: 'system',
        reason: 'Website prepaid pass paid through PayPal',
        metadata: auditMeta,
      });
    }
    // A pass never renews: schedule its end now. The processor runs
    // CANCEL_IMMEDIATELY at currentPeriodEnd, falls back to Free and emails.
    if (
      subscription.status === SubscriptionState.PROVISIONING ||
      subscription.status === SubscriptionState.ACTIVE
    ) {
      await this.lifecycleService.executeTransition({
        subscriptionId: subscription.id,
        action: SubscriptionAction.REQUEST_CANCEL,
        actorType: 'system',
        reason: `Prepaid pass ends after ${meta.durationDays} days`,
        metadata: auditMeta,
      });
    }

    await this.entitlementService.invalidateEntitlementCache(payment.organizationId);
    await this.auditService.log({
      organizationId: payment.organizationId,
      actorUserId: ctx.actorUserId,
      actorType: ctx.actorUserId ? 'user' : 'system',
      action: 'billing.web_pass.granted',
      entityType: 'subscription',
      entityId: subscription.id,
      metadata: { ...auditMeta, plan: meta.plan, period: meta.period, paymentId: payment.id },
    });
    return end;
  }

  // ---- refunds ----

  private async handleRefund(type: string, resource: Record<string, unknown>): Promise<string> {
    const payment = await this.findPaymentForResource(resource);
    if (!payment) return 'unmatched';
    if (payment.status === 'refunded') return 'already_refunded';

    const amount = resource['amount'] as Record<string, unknown> | undefined;
    const refundedMinor =
      typeof amount?.['value'] === 'string' ? Math.round(Number(amount['value']) * 100) : payment.amount;
    const refundId = typeof resource['id'] === 'string' ? resource['id'] : null;
    const full = type === 'PAYMENT.CAPTURE.REVERSED' || refundedMinor >= payment.amount;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        ...(full && { status: 'refunded' }),
        refundedAt: new Date(),
        refundedAmount: refundedMinor,
        refundReason: type === 'PAYMENT.CAPTURE.REVERSED' ? 'chargeback' : 'refund',
        // refundId is @unique; a reversal reuses the capture id, so only store refund ids.
        ...(type === 'PAYMENT.CAPTURE.REFUNDED' && refundId && { refundId }),
      },
    });

    if (full && payment.subscriptionId) {
      await this.revokePass(payment.subscriptionId, payment.organizationId, type);
    }
    await this.auditService.log({
      organizationId: payment.organizationId,
      actorType: 'system',
      action: full ? 'billing.web_pass.refunded' : 'billing.web_pass.partially_refunded',
      entityType: 'payment',
      entityId: payment.id,
      metadata: { eventType: type, refundedAmount: refundedMinor },
    });
    return full ? 'refunded' : 'partially_refunded';
  }

  private async revokePass(subscriptionId: string, organizationId: string, reason: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!sub || !ACCESSIBLE_STATE_VALUES.includes(sub.status)) return;
    await this.lifecycleService.executeTransition({
      subscriptionId,
      action: SubscriptionAction.CANCEL_IMMEDIATELY,
      actorType: 'system',
      reason: `Website pass refunded (${reason})`,
    });
    if (!(await this.subscriptionsService.hasAccessibleSubscription(organizationId))) {
      await this.prisma.subscription.create({
        data: {
          organizationId,
          planCode: 'free',
          status: SubscriptionState.ACTIVE,
          seats: 1,
          entitlementsJson: this.subscriptionsService.getDefaultEntitlements(
            'free',
          ) as unknown as Prisma.InputJsonValue,
        },
      });
    }
    await this.entitlementService.invalidateEntitlementCache(organizationId);
  }

  // ---- helpers ----

  /** One paid plan at a time: a pass cannot stack on a store subscription or another pass. */
  private async assertNoPaidPlan(organizationId: string): Promise<void> {
    const paid = await this.prisma.subscription.findFirst({
      where: {
        organizationId,
        status: { in: ACCESSIBLE_STATE_VALUES },
        planCode: { not: 'free' },
      },
      select: { id: true, planCode: true, currentPeriodEnd: true },
    });
    if (paid) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        code: WEB_PASS_ALREADY_ACTIVE_CODE,
        message: 'Your account already has an active paid plan.',
      });
    }
  }

  private async findPaymentForResource(resource: Record<string, unknown>): Promise<PassPayment | null> {
    // invoice_id is our Payment id; fall back to the order id on captures.
    const invoiceId = typeof resource['invoice_id'] === 'string' ? resource['invoice_id'] : null;
    if (invoiceId && /^[0-9a-f-]{36}$/i.test(invoiceId)) {
      const byId = await this.prisma.payment.findFirst({
        where: { id: invoiceId, provider: WEB_PASS_PROVIDER },
      });
      if (byId) return byId;
    }
    const supplementary = resource['supplementary_data'] as Record<string, unknown> | undefined;
    const related = supplementary?.['related_ids'] as Record<string, unknown> | undefined;
    const orderId = typeof related?.['order_id'] === 'string' ? related['order_id'] : null;
    if (orderId) {
      return this.prisma.payment.findFirst({
        where: { providerInvoiceId: orderId, provider: WEB_PASS_PROVIDER },
      });
    }
    return null;
  }

  private readMetadata(payment: PassPayment): WebPassMetadata {
    const meta = (payment.metadata ?? {}) as Record<string, unknown>;
    if (meta['kind'] !== 'web_pass' || !isWebPassPlan(meta['plan']) || !isWebPassPeriod(meta['period'])) {
      throw new NotFoundException('Order not found');
    }
    return meta as unknown as WebPassMetadata;
  }

  private async grantedResult(payment: PassPayment, meta: WebPassMetadata): Promise<WebPassCaptureResult> {
    const sub = payment.subscriptionId
      ? await this.prisma.subscription.findUnique({
          where: { id: payment.subscriptionId },
          select: { currentPeriodEnd: true },
        })
      : null;
    return {
      status: 'granted',
      plan: meta.plan,
      period: meta.period,
      expiresAt: sub?.currentPeriodEnd?.toISOString() ?? null,
    };
  }

  private async markFailed(paymentId: string, reason: string): Promise<void> {
    await this.prisma.payment.updateMany({
      where: { id: paymentId, status: { in: ['pending', 'processing'] } },
      data: { status: 'failed', failedAt: new Date(), failureReason: reason },
    });
  }
}

/** Declined or mismatched payment: delivering the webhook again cannot change it. */
function isFinalRefusal(err: unknown): boolean {
  if (!(err instanceof HttpException)) return false;
  const status: number = err.getStatus();
  return status === 402 || status === 409;
}

/** A webhook capture resource in the same shape as a capture response. */
function captureFromResource(resource: Record<string, unknown>): PaypalCapture {
  const amount = resource['amount'] as Record<string, unknown> | undefined;
  const value = amount?.['value'];
  const supplementary = resource['supplementary_data'] as Record<string, unknown> | undefined;
  const related = supplementary?.['related_ids'] as Record<string, unknown> | undefined;
  return {
    orderId: typeof related?.['order_id'] === 'string' ? related['order_id'] : '',
    orderStatus: 'COMPLETED',
    captureId: typeof resource['id'] === 'string' ? resource['id'] : null,
    captureStatus: typeof resource['status'] === 'string' ? resource['status'] : null,
    amountMinor:
      typeof value === 'string' && /^\d+(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : null,
    currency: typeof amount?.['currency_code'] === 'string' ? amount['currency_code'] : null,
    customId: typeof resource['custom_id'] === 'string' ? resource['custom_id'] : null,
    invoiceId: typeof resource['invoice_id'] === 'string' ? resource['invoice_id'] : null,
  };
}
