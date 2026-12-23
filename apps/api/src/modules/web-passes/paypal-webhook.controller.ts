import {
  BadRequestException,
  Controller,
  HttpCode,
  Logger,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';

import { PaypalClient } from './paypal.client';
import { WebPassesService } from './web-passes.service';

/**
 * PayPal webhook for website passes. Public: PayPal posts here. Every delivery
 * is verified with PayPal before anything is read from it. Handling is
 * idempotent, so PayPal's retries are harmless.
 */
@ApiExcludeController()
@Controller('web-passes/webhooks')
@SkipThrottle()
export class PaypalWebhookController {
  private readonly logger = new Logger(PaypalWebhookController.name);

  constructor(
    private readonly paypal: PaypalClient,
    private readonly webPasses: WebPassesService,
  ) {}

  @Post('paypal')
  @HttpCode(200)
  async handle(@Req() req: RawBodyRequest<Request>) {
    const rawBody = req.rawBody?.toString();
    if (!rawBody) throw new BadRequestException('Missing request body');

    let event: unknown;
    try {
      event = JSON.parse(rawBody);
    } catch {
      throw new BadRequestException('Invalid JSON');
    }
    if (typeof event !== 'object' || event === null || Array.isArray(event)) {
      throw new BadRequestException('Invalid event');
    }

    const verification = await this.paypal.verifyWebhook(
      req.headers as Record<string, string | undefined>,
      event,
    );
    if (verification === 'missing') throw new BadRequestException('Missing PayPal signature headers');
    if (verification !== 'valid') {
      this.logger.warn('Rejected a PayPal webhook that failed verification');
      throw new BadRequestException('Invalid webhook signature');
    }

    const outcome = await this.webPasses.handleWebhookEvent(event as Record<string, unknown>);
    return { received: true, outcome };
  }
}
