import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { WebPassesService } from './web-passes.service';

/**
 * The public half of website passes. The checkout page is public (payment
 * reviewers walk it signed out), so whether payment is open must be readable
 * without a session. It returns one boolean and touches no account data.
 */
@ApiTags('Web passes')
@Controller('web-passes')
@Throttle({ default: { ttl: 60000, limit: 60 } })
export class WebPassesPublicController {
  constructor(private readonly webPasses: WebPassesService) {}

  @Get('availability')
  @ApiOperation({ summary: 'Whether a website pass can be bought right now' })
  getAvailability() {
    return { success: true, data: { available: this.webPasses.isCheckoutAvailable() } };
  }
}
