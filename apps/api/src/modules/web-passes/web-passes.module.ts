import { Module } from '@nestjs/common';

import { PaypalClient } from './paypal.client';
import { PaypalWebhookController } from './paypal-webhook.controller';
import { WebPassesController } from './web-passes.controller';
import { WebPassesPublicController } from './web-passes-public.controller';
import { WebPassesService } from './web-passes.service';

/** Website prepaid passes (Edu/Pro, 30 or 365 days) paid through PayPal. */
@Module({
  controllers: [WebPassesPublicController, WebPassesController, PaypalWebhookController],
  providers: [PaypalClient, WebPassesService],
  exports: [WebPassesService],
})
export class WebPassesModule {}
