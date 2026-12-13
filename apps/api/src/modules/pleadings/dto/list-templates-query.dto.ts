import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import { PRACTICE_AREA_KEYS, TEMPLATE_CATEGORIES } from '../practice-areas';

export class ListTemplatesQueryDto {
  @ApiPropertyOptional({ enum: TEMPLATE_CATEGORIES })
  @IsIn(TEMPLATE_CATEGORIES)
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ enum: PRACTICE_AREA_KEYS })
  @IsIn(PRACTICE_AREA_KEYS)
  @IsOptional()
  practiceArea?: string;

  @ApiPropertyOptional({ description: 'Search template names and descriptions' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @IsOptional()
  q?: string;
}
