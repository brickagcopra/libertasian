import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import {
  WEB_PASS_PERIODS,
  WEB_PASS_PLANS,
  type WebPassPeriod,
  type WebPassPlan,
} from '../web-pass-catalog';

export class CreateWebPassOrderDto {
  @ApiProperty({ enum: WEB_PASS_PLANS })
  @IsIn(WEB_PASS_PLANS)
  plan!: WebPassPlan;

  @ApiProperty({ enum: WEB_PASS_PERIODS })
  @IsIn(WEB_PASS_PERIODS)
  period!: WebPassPeriod;
}
