import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { JwtPayload } from '@libertasian/types';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequiredPermissions } from '../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { MfaGuard } from '../../common/guards/mfa.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { ListWebPassSalesDto, RecordPassInvoiceDto } from './dto/web-pass-sales.dto';
import { WebPassSalesService } from './web-pass-sales.service';

@ApiTags('Admin web pass sales')
@Controller('admin/web-passes/sales')
@UseGuards(JwtAuthGuard, MfaGuard, TenantGuard, PermissionsGuard)
@RequiredPermissions({ permissions: ['admin:billing'], mode: 'any' })
@ApiBearerAuth()
@Throttle({ default: { ttl: 60000, limit: 100 } })
export class WebPassSalesAdminController {
  constructor(private readonly sales: WebPassSalesService) {}

  @Get()
  @ApiOperation({ summary: 'List website pass sales and their invoices' })
  async list(@Query() query: ListWebPassSalesDto) {
    return { success: true, ...(await this.sales.list(query)) };
  }

  @Put(':paymentId/invoice')
  @ApiOperation({ summary: 'Record the paper invoice issued for a sale' })
  async recordInvoice(
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Body() dto: RecordPassInvoiceDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return { success: true, data: await this.sales.recordInvoice(paymentId, dto, user.sub) };
  }

  @Delete(':paymentId/invoice')
  @ApiOperation({ summary: 'Remove an invoice recorded by mistake' })
  async clearInvoice(@Param('paymentId', ParseUUIDPipe) paymentId: string, @CurrentUser() user: JwtPayload) {
    return { success: true, data: await this.sales.clearInvoice(paymentId, user.sub) };
  }
}
