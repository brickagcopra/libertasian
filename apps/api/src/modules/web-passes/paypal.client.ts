import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Minimal PayPal REST client for one-time website passes (Orders v2).
 *
 * Only the four calls the pass flow needs: OAuth token, create order, capture
 * order, verify webhook signature. Nothing outside this file may know PayPal's
 * wire format.
 *
 * Flow (redirect, no PayPal JS SDK, so the site's CSP `script-src 'self'`
 * stays as it is):
 *   1. createOrder → PayPal returns a `payer-action` URL; the browser goes there.
 *   2. The buyer pays with a PayPal account or a card on PayPal's page.
 *   3. PayPal sends the buyer back to our return URL with `?token=<orderId>`.
 *   4. captureOrder takes the money. Only a COMPLETED capture grants a pass.
 */

export type PaypalEnvironment = 'sandbox' | 'live';

const API_BASE: Record<PaypalEnvironment, string> = {
  sandbox: 'https://api-m.sandbox.paypal.com',
  live: 'https://api-m.paypal.com',
};

/** Refresh the cached token this long before PayPal says it expires. */
const TOKEN_SAFETY_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

export class PaypalApiError extends Error {
  constructor(
    readonly status: number,
    /** PayPal's `name` / first `issue`, when the body carried one. */
    readonly code: string | null,
  ) {
    super(`PayPal API error: ${status}${code ? ` (${code})` : ''}`);
    this.name = 'PaypalApiError';
  }
}

export interface CreatePaypalOrderParams {
  /** Our Payment row id: PayPal idempotency key and `invoice_id`. */
  referenceId: string;
  /** Our organization id, echoed back on captures and webhooks. */
  customId: string;
  description: string;
  /** Amount in centavos. */
  amountMinor: number;
  currency: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface PaypalOrder {
  id: string;
  status: string;
  /** Where the buyer approves the payment (null once approved or captured). */
  approveUrl: string | null;
}

export interface PaypalCapture {
  orderId: string;
  orderStatus: string;
  captureId: string | null;
  captureStatus: string | null;
  /** Captured amount in centavos, null when PayPal returned none. */
  amountMinor: number | null;
  currency: string | null;
  customId: string | null;
  invoiceId: string | null;
}

export type PaypalWebhookVerification = 'valid' | 'missing' | 'invalid';

/** Convert centavos to PayPal's decimal string ("1990.00"). */
export function toPaypalAmount(amountMinor: number): string {
  return (amountMinor / 100).toFixed(2);
}

/** Convert PayPal's decimal string to centavos; null if it is not a number. */
export function fromPaypalAmount(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+(\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value) * 100);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Pick the first capture out of an order body (capture response or GET order). */
export function parseCapture(body: unknown): PaypalCapture {
  const order = isRecord(body) ? body : {};
  const units = Array.isArray(order['purchase_units']) ? order['purchase_units'] : [];
  const unit = isRecord(units[0]) ? units[0] : {};
  const payments = isRecord(unit['payments']) ? unit['payments'] : {};
  const captures = Array.isArray(payments['captures']) ? payments['captures'] : [];
  const capture = isRecord(captures[0]) ? captures[0] : null;
  const amount = capture && isRecord(capture['amount']) ? capture['amount'] : null;

  return {
    orderId: str(order['id']) ?? '',
    orderStatus: str(order['status']) ?? 'UNKNOWN',
    captureId: capture ? str(capture['id']) : null,
    captureStatus: capture ? str(capture['status']) : null,
    amountMinor: amount ? fromPaypalAmount(amount['value']) : null,
    currency: amount ? str(amount['currency_code']) : null,
    customId: (capture && str(capture['custom_id'])) ?? str(unit['custom_id']),
    invoiceId: (capture && str(capture['invoice_id'])) ?? str(unit['invoice_id']),
  };
}

@Injectable()
export class PaypalClient {
  private readonly logger = new Logger(PaypalClient.name);
  private cachedToken: { value: string; expiresAt: number } | null = null;

  constructor(private readonly config: ConfigService) {}

  get environment(): PaypalEnvironment {
    return this.config.get<string>('PAYPAL_ENV') === 'live' ? 'live' : 'sandbox';
  }

  /** True when a client id and secret are configured. */
  isConfigured(): boolean {
    return Boolean(this.clientId() && this.clientSecret());
  }

  async createOrder(params: CreatePaypalOrderParams): Promise<PaypalOrder> {
    const body = {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: params.referenceId,
          invoice_id: params.referenceId,
          custom_id: params.customId,
          description: params.description.slice(0, 127),
          amount: {
            currency_code: params.currency,
            value: toPaypalAmount(params.amountMinor),
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: 'LIBERTASIAN',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            return_url: params.returnUrl,
            cancel_url: params.cancelUrl,
          },
        },
      },
    };

    const res = await this.request('POST', '/v2/checkout/orders', body, {
      'PayPal-Request-Id': `order-${params.referenceId}`,
    });
    const order = isRecord(res) ? res : {};
    const links = Array.isArray(order['links']) ? order['links'] : [];
    const approve = links.find(
      (l) => isRecord(l) && (l['rel'] === 'payer-action' || l['rel'] === 'approve'),
    );
    return {
      id: str(order['id']) ?? '',
      status: str(order['status']) ?? 'UNKNOWN',
      approveUrl: isRecord(approve) ? str(approve['href']) : null,
    };
  }

  /**
   * Capture an approved order. PayPal answers 422 ORDER_ALREADY_CAPTURED when
   * the webhook or a second tab got there first; that case is resolved by
   * reading the order instead, so capture is safe to call more than once.
   */
  async captureOrder(orderId: string): Promise<PaypalCapture> {
    try {
      const res = await this.request(
        'POST',
        `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
        {},
        { 'PayPal-Request-Id': `capture-${orderId}` },
      );
      return parseCapture(res);
    } catch (err) {
      if (err instanceof PaypalApiError && err.code === 'ORDER_ALREADY_CAPTURED') {
        return this.getOrder(orderId);
      }
      throw err;
    }
  }

  async getOrder(orderId: string): Promise<PaypalCapture> {
    const res = await this.request('GET', `/v2/checkout/orders/${encodeURIComponent(orderId)}`);
    return parseCapture(res);
  }

  /**
   * Ask PayPal whether a webhook delivery is genuine. PayPal signs with a
   * certificate chain, so verification is delegated to its own endpoint.
   */
  async verifyWebhook(
    headers: Record<string, string | undefined>,
    event: unknown,
  ): Promise<PaypalWebhookVerification> {
    const webhookId = this.config.get<string>('PAYPAL_WEBHOOK_ID');
    const required = {
      auth_algo: headers['paypal-auth-algo'],
      cert_url: headers['paypal-cert-url'],
      transmission_id: headers['paypal-transmission-id'],
      transmission_sig: headers['paypal-transmission-sig'],
      transmission_time: headers['paypal-transmission-time'],
    };
    if (Object.values(required).some((v) => !v)) return 'missing';
    if (!webhookId) {
      this.logger.error('PAYPAL_WEBHOOK_ID is not set; refusing PayPal webhooks');
      return 'invalid';
    }
    try {
      const res = await this.request('POST', '/v1/notifications/verify-webhook-signature', {
        ...required,
        webhook_id: webhookId,
        webhook_event: event,
      });
      return isRecord(res) && res['verification_status'] === 'SUCCESS' ? 'valid' : 'invalid';
    } catch (err) {
      this.logger.warn(`PayPal webhook verification call failed: ${String(err)}`);
      return 'invalid';
    }
  }

  // ---- transport ----

  private clientId(): string {
    return this.config.get<string>('PAYPAL_CLIENT_ID') ?? '';
  }

  private clientSecret(): string {
    return this.config.get<string>('PAYPAL_CLIENT_SECRET') ?? '';
  }

  private async accessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.value;
    }
    if (!this.isConfigured()) {
      throw new PaypalApiError(503, 'PAYPAL_NOT_CONFIGURED');
    }
    const basic = Buffer.from(`${this.clientId()}:${this.clientSecret()}`).toString('base64');
    const res = await fetch(`${API_BASE[this.environment]}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new PaypalApiError(res.status, 'OAUTH_FAILED');
    }
    const json: unknown = await res.json();
    const token = isRecord(json) ? str(json['access_token']) : null;
    const expiresIn = isRecord(json) && typeof json['expires_in'] === 'number' ? json['expires_in'] : 0;
    if (!token) throw new PaypalApiError(502, 'OAUTH_NO_TOKEN');
    this.cachedToken = {
      value: token,
      expiresAt: Date.now() + expiresIn * 1000 - TOKEN_SAFETY_MS,
    };
    return token;
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    extraHeaders: Record<string, string> = {},
  ): Promise<unknown> {
    const token = await this.accessToken();
    const res = await fetch(`${API_BASE[this.environment]}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        ...extraHeaders,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      if (res.status === 401) this.cachedToken = null;
      throw new PaypalApiError(res.status, extractErrorCode(json));
    }
    return json;
  }
}

function extractErrorCode(json: unknown): string | null {
  if (!isRecord(json)) return null;
  const details = Array.isArray(json['details']) ? json['details'] : [];
  const first = isRecord(details[0]) ? str(details[0]['issue']) : null;
  return first ?? str(json['name']);
}
