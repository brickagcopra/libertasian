import {
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { DOCUMENT_TYPE_VALUES } from '@libertasian/types';

// The concrete `legal_documents.document_type` values come from the shared
// DOCUMENT_TYPE_VALUES (the same list search accepts). This whitelist used to
// hold only the abstract classes ('case', 'statute', …), which no row carries,
// so every Library type chip returned an empty list. The legacy values below
// stay accepted for consumers that already pass them.
const DOCUMENT_TYPES: string[] = [
  ...new Set<string>([
    ...DOCUMENT_TYPE_VALUES,
    'rule', 'issuance', 'memorandum',
    'order', 'digest', 'reviewer', 'user_private_doc',
  ]),
];

const STATUSES = ['draft', 'published', 'unpublished', 'archived'] as const;

export class ListDocumentsQueryDto {
  @ApiPropertyOptional({ description: 'Cursor for pagination (document ID)' })
  @IsUUID()
  @IsOptional()
  cursor?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional({
    description: 'One document type, or several comma-separated (`decision,resolution`).',
    enum: DOCUMENT_TYPES,
    isArray: true,
  })
  // `documentType=a`, `documentType=a,b` and `?documentType=a&documentType=b`
  // all normalise to string[] so the service sees one shape.
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    const raw: unknown[] = Array.isArray(value) ? value : String(value).split(',');
    const values = raw.map((entry) => String(entry).trim()).filter((entry) => entry.length > 0);
    return values.length > 0 ? values : undefined;
  })
  @IsArray()
  @IsIn(DOCUMENT_TYPES, { each: true })
  @IsOptional()
  documentType?: string[];

  @ApiPropertyOptional({
    description: 'Bar subject tag code (as listed by GET /study/bar-subjects).',
  })
  @IsString()
  @MaxLength(64)
  @Matches(/^[a-z0-9_]+$/)
  @IsOptional()
  barSubjectCode?: string;

  @ApiPropertyOptional({ enum: STATUSES })
  @IsString()
  @IsOptional()
  @IsIn(STATUSES)
  status?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  court?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  ponente?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  sourceId?: string;

  @ApiPropertyOptional({ description: 'Filter by G.R. number' })
  @IsString()
  @IsOptional()
  grNo?: string;

  @ApiPropertyOptional({ description: 'Start of decision date range (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'End of decision date range (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'Search in title' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Only published documents', default: false })
  @IsOptional()
  publishedOnly?: string;
}
