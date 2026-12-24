import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { ListWebPassSalesDto, RecordPassInvoiceDto, WebPassSalesView } from './dto/web-pass-sales.dto';
import { WEB_PASS_PROVIDER } from './web-pass-catalog';

/**
 * Sales below this may share one end-of-day invoice (BIR RR 7-2024 Sec. 6(A)(2)).
 * In centavos.
 */
const OWN_INVOICE_FROM_MINOR = 50_000;

/** Money was received. A later refund does not undo the sale's invoice. */
const PAID_STATUSES = ['succeeded', 'refunded'];

export interface WebPassSale {
  id: string;
  soldAt: string;
  description: string;
  amount: number;
  currency: string;
  /** paid; refunded; unfinished = PayPal is clearing it, or paid but access was not granted. */
  status: 'paid' | 'refunded' | 'unfinished';
  /** PayPal captured the money. True on an unfinished sale means the buyer paid and has no access. */
  moneyReceived: boolean;
  buyerName: string | null;
  buyerEmail: string | null;
  accountName: string;
  paypalOrderId: string;
  paypalCaptureId: string | null;
  refundedAmount: number | null;
  refundedAt: string | null;
  refundReason: string | null;
  isTest: boolean;
  invoiceNumber: string | null;
  invoiceDate: string | null;
}

const saleInclude = { organization: { select: { name: true } } } satisfies Prisma.PaymentInclude;
type SaleRow = Prisma.PaymentGetPayload<{ include: typeof saleInclude }>;
type Buyer = { fullName: string; email: string };

/** Admin record of website pass sales and the paper invoices issued for them. */
@Injectable()
export class WebPassSalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async list(query: ListWebPassSalesDto) {
    const view = query.view ?? 'to_invoice';
    const limit = query.limit ?? 25;
    // Oldest first while invoicing, so serial numbers follow the order of sale.
    const dir = view === 'to_invoice' ? 'asc' : 'desc';

    const [found, toInvoice, unfinished] = await Promise.all([
      this.prisma.payment.findMany({
        where: whereFor(view),
        include: saleInclude,
        orderBy: [{ createdAt: dir }, { id: dir }],
        // No `skip: 1`: once the cursor sale is invoiced it leaves this view, and
        // skipping would then drop the next sale instead. It is filtered out below.
        take: limit + (query.cursor ? 2 : 1),
        ...(query.cursor && { cursor: { id: query.cursor } }),
      }),
      this.prisma.payment.count({ where: whereFor('to_invoice') }),
      this.prisma.payment.count({ where: whereFor('unfinished') }),
    ]);

    const rows = found.filter((row) => row.id !== query.cursor);
    const page = rows.slice(0, limit);
    return {
      data: await this.toSales(page),
      meta: {
        nextCursor: rows.length > limit ? (page[page.length - 1]?.id ?? null) : null,
        counts: { toInvoice, unfinished },
      },
    };
  }

  async recordInvoice(paymentId: string, dto: RecordPassInvoiceDto, adminUserId: string): Promise<WebPassSale> {
    const sale = await this.findPaidSale(paymentId);
    const invoiceDate = parseDay(dto.invoiceDate);
    if (!invoiceDate) throw new BadRequestException('That invoice date does not exist.');
    if (dto.invoiceDate > manilaDay(new Date())) {
      throw new BadRequestException('The invoice date cannot be in the future.');
    }
    const soldDay = manilaDay(sale.paidAt);
    if (dto.invoiceDate < soldDay) {
      throw new BadRequestException(`The invoice date cannot be before the sale (${soldDay}).`);
    }

    const sharing = await this.prisma.payment.findMany({
      where: {
        birInvoiceNumber: { equals: dto.invoiceNumber, mode: 'insensitive' },
        id: { not: paymentId },
      },
      select: { amount: true, paidAt: true, birInvoiceDate: true },
    });
    const mayShare = sharing.every(
      (other) =>
        other.amount < OWN_INVOICE_FROM_MINOR &&
        sale.amount < OWN_INVOICE_FROM_MINOR &&
        other.paidAt !== null &&
        manilaDay(other.paidAt) === soldDay &&
        other.birInvoiceDate?.getTime() === invoiceDate.getTime(),
    );
    if (!mayShare) {
      throw new ConflictException(
        `Invoice ${dto.invoiceNumber} is already recorded for another sale. Only sales under ₱500 made on the same day can share one invoice.`,
      );
    }

    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { birInvoiceNumber: dto.invoiceNumber, birInvoiceDate: invoiceDate },
    });
    await this.audit('billing.web_pass.invoice_recorded', sale, adminUserId, {
      invoiceNumber: dto.invoiceNumber,
      invoiceDate: dto.invoiceDate,
    });
    return this.getSale(paymentId);
  }

  /** Undo a mistaken entry. The audit log keeps what was removed. */
  async clearInvoice(paymentId: string, adminUserId: string): Promise<WebPassSale> {
    const sale = await this.findPaidSale(paymentId);
    if (sale.birInvoiceNumber !== null) {
      await this.prisma.payment.update({
        where: { id: paymentId },
        data: { birInvoiceNumber: null, birInvoiceDate: null },
      });
      await this.audit('billing.web_pass.invoice_cleared', sale, adminUserId, {});
    }
    return this.getSale(paymentId);
  }

  private async findPaidSale(paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, provider: WEB_PASS_PROVIDER },
    });
    if (!payment) throw new NotFoundException('Sale not found');
    if (!PAID_STATUSES.includes(payment.status) || !payment.paidAt) {
      throw new ConflictException('This payment is not finished, so it cannot be invoiced yet.');
    }
    return { ...payment, paidAt: payment.paidAt };
  }

  private async getSale(paymentId: string): Promise<WebPassSale> {
    const row = await this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId }, include: saleInclude });
    const [sale] = await this.toSales([row]);
    return sale!;
  }

  private async audit(
    action: string,
    sale: { id: string; organizationId: string; birInvoiceNumber: string | null; birInvoiceDate: Date | null },
    actorUserId: string,
    metadata: Record<string, unknown>,
  ) {
    await this.auditService.log({
      organizationId: sale.organizationId,
      actorUserId,
      actorType: 'user',
      action,
      entityType: 'payment',
      entityId: sale.id,
      metadata: {
        ...metadata,
        previousInvoiceNumber: sale.birInvoiceNumber,
        previousInvoiceDate: isoDay(sale.birInvoiceDate),
      },
    });
  }

  private async toSales(rows: SaleRow[]): Promise<WebPassSale[]> {
    const buyerIds = [...new Set(rows.map((r) => metaString(r, 'buyerUserId')).filter((id) => id !== null))];
    const users = buyerIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: buyerIds } },
          select: { id: true, fullName: true, email: true },
        })
      : [];
    const buyers = new Map<string, Buyer>(users.map((u) => [u.id, u]));
    return rows.map((row) => toSale(row, buyers.get(metaString(row, 'buyerUserId') ?? '')));
  }
}

function whereFor(view: WebPassSalesView): Prisma.PaymentWhereInput {
  const provider = WEB_PASS_PROVIDER;
  switch (view) {
    case 'to_invoice':
      return { provider, status: { in: PAID_STATUSES }, birInvoiceNumber: null };
    case 'invoiced':
      return { provider, birInvoiceNumber: { not: null } };
    case 'unfinished':
      return { provider, status: 'processing' };
    case 'all':
      // Never `pending` or `failed`: those are checkouts nobody paid for.
      return { provider, status: { in: [...PAID_STATUSES, 'processing'] } };
  }
}

function toSale(row: SaleRow, buyer: Buyer | undefined): WebPassSale {
  const captureId = metaString(row, 'captureId');
  const paid = PAID_STATUSES.includes(row.status);
  return {
    id: row.id,
    soldAt: (row.paidAt ?? row.createdAt).toISOString(),
    description: row.description ?? 'LIBERTASIAN prepaid pass',
    amount: row.amount,
    currency: row.currency,
    status: row.status === 'refunded' ? 'refunded' : paid ? 'paid' : 'unfinished',
    moneyReceived: paid || captureId !== null,
    buyerName: buyer?.fullName ?? null,
    buyerEmail: buyer?.email ?? null,
    accountName: row.organization.name,
    paypalOrderId: row.providerInvoiceId,
    paypalCaptureId: captureId,
    refundedAmount: row.refundedAmount,
    refundedAt: row.refundedAt?.toISOString() ?? null,
    refundReason: row.refundReason,
    isTest: metaString(row, 'paypalEnv') !== 'live',
    invoiceNumber: row.birInvoiceNumber,
    invoiceDate: isoDay(row.birInvoiceDate),
  };
}

function metaString(row: { metadata: Prisma.JsonValue }, key: string): string | null {
  const meta = row.metadata;
  if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) return null;
  const value = meta[key];
  return typeof value === 'string' ? value : null;
}

/** Calendar day in Manila, YYYY-MM-DD. */
function manilaDay(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
}

/** A DATE column comes back as UTC midnight. */
function isoDay(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

/** UTC midnight for a DATE column; null for days like 2026-02-30. */
function parseDay(day: string): Date | null {
  const date = new Date(`${day}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && isoDay(date) === day ? date : null;
}
