import { Body, Controller, Get, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { JwtPayload } from '@libertasian/types';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CreateWebPassOrderDto } from './dto/create-web-pass-order.dto';
import { WebPassesService } from './web-passes.service';

/** PayPal order ids are upper-case alphanumerics (e.g. 5O190127TN364715T). */
const ORDER_ID_RE = /^[A-Z0-9]{10,40}$/;

@ApiTags('Web passes')
@Controller('web-passes')
@UseGuards(JwtAuthGuard, TenantGuard)
@ApiBearerAuth()
@Throttle({ default: { ttl: 60000, limit: 20 } })
export class WebPassesController {
  constructor(private readonly webPasses: WebPassesService) {}

  @Get('availability')
  @ApiOperation({ summary: 'Whether a website pass can be bought right now' })
  getAvailability() {
    return { success: true, data: { available: this.webPasses.isCheckoutAvailable() } };
  }

  @Post('orders')
  @ApiOperation({ summary: 'Start a PayPal payment for a prepaid pass' })
  @Throttle({ default: { ttl: 60 * 60 * 1000, limit: 10 } })
  async createOrder(@CurrentUser() user: JwtPayload, @Body() dto: CreateWebPassOrderDto) {
    const data = await this.webPasses.createOrder(user.organizationId, user.sub, dto.plan, dto.period);
    return { success: true, data };
  }

  @Post('orders/:orderId/capture')
  @ApiOperation({ summary: 'Confirm a PayPal payment and activate the pass' })
  async captureOrder(@CurrentUser() user: JwtPayload, @Param('orderId') orderId: string) {
    if (!ORDER_ID_RE.test(orderId)) {
      throw new NotFoundException('Order not found');
    }
    const data = await this.webPasses.captureOrder(user.organizationId, user.sub, orderId);
    return { success: true, data };
  }
}
