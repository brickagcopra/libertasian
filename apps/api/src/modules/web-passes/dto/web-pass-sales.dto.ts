import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Matches, Max, Min } from 'class-validator';

export const WEB_PASS_SALES_VIEWS = ['to_invoice', 'invoiced', 'unfinished', 'all'] as const;
export type WebPassSalesView = (typeof WEB_PASS_SALES_VIEWS)[number];

export class ListWebPassSalesDto {
  @IsOptional()
  @IsIn(WEB_PASS_SALES_VIEWS)
  view?: WebPassSalesView;

  @IsOptional()
  @IsUUID()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class RecordPassInvoiceDto {
  /** Serial number printed on the paper invoice; leading zeros are kept. */
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @Matches(/^[A-Za-z0-9][A-Za-z0-9 /-]{0,49}$/, {
    message: 'Invoice number may only contain letters, numbers, spaces, dashes and slashes',
  })
  invoiceNumber!: string;

  /** Date written on the invoice, as a Manila calendar day. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Invoice date must be YYYY-MM-DD' })
  invoiceDate!: string;
}
