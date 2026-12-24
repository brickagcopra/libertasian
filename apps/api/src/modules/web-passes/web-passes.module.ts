import { Module } from '@nestjs/common';

import { PaypalClient } from './paypal.client';
import { PaypalWebhookController } from './paypal-webhook.controller';
import { WebPassSalesAdminController } from './web-pass-sales-admin.controller';
import { WebPassSalesService } from './web-pass-sales.service';
import { WebPassesController } from './web-passes.controller';
import { WebPassesPublicController } from './web-passes-public.controller';
import { WebPassesService } from './web-passes.service';

/** Website prepaid passes (Edu/Pro, 30 or 365 days) paid through PayPal. */
@Module({
  controllers: [
    WebPassesPublicController,
    WebPassesController,
    WebPassSalesAdminController,
    PaypalWebhookController,
  ],
  providers: [PaypalClient, WebPassesService, WebPassSalesService],
  exports: [WebPassesService],
})
export class WebPassesModule {}
