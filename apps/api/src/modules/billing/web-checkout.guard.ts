import {
  CanActivate,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Whether the web (gateway) checkout may start a NEW paid subscription.
 *
 * STRICT `=== true`, default false. No payment gateway has approved
 * LIBERTASIAN for live payments, and prod runs the gateway on a TEST key. With
 * checkout open, a web user could complete a sandbox checkout, collect no
 * money, and still be activated onto a paid plan (it happened 2026-12-01).
 * Paid plans are sold through the iOS and Android in-app stores until a live
 * gateway is approved; flip `WEB_CHECKOUT_ENABLED=true` only then.
 *
 * Only paths that START a subscription are gated. Cancel, payment methods,
 * invoices and the gateway webhooks stay open so existing rows can be managed
 * and reconciled.
 */
export function isWebCheckoutEnabled(config: ConfigService): boolean {
  return config.get<boolean | string>('WEB_CHECKOUT_ENABLED') === true;
}

export const WEB_CHECKOUT_UNAVAILABLE_CODE = 'web_checkout_unavailable';

@Injectable()
export class WebCheckoutEnabledGuard implements CanActivate {
  private readonly logger = new Logger(WebCheckoutEnabledGuard.name);

  constructor(private readonly config: ConfigService) {}

  canActivate(): boolean {
    if (isWebCheckoutEnabled(this.config)) return true;
    this.logger.warn('Refused a web checkout request: WEB_CHECKOUT_ENABLED is off');
    throw new HttpException(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: WEB_CHECKOUT_UNAVAILABLE_CODE,
        message:
          'Online checkout is not available yet. Plans can be purchased in the LIBERTASIAN app on iOS and Android.',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}
