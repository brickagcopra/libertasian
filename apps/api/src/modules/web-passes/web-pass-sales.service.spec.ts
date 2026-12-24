import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ListWebPassSalesDto, RecordPassInvoiceDto } from './dto/web-pass-sales.dto';
import { WebPassSalesService } from './web-pass-sales.service';

const ADMIN = '99999999-9999-4999-8999-999999999999';
const BUYER = '22222222-2222-4222-8222-222222222222';
type Row = Record<string, unknown>;

function sale(over: Row = {}): Row {
  return {
    id: 'pay-1',
    organizationId: 'org-1',
    organization: { name: 'Cruz Law' },
    provider: 'paypal',
    providerInvoiceId: '5O190127TN364715T',
    amount: 199000,
    currency: 'PHP',
    status: 'succeeded',
    description: 'LIBERTASIAN Pro prepaid pass, 30 days',
    // 01:00 on December 21 in Manila, still December 20 in UTC.
    paidAt: new Date('2026-12-20T17:00:00Z'),
    createdAt: new Date('2026-12-20T16:58:00Z'),
    refundedAmount: null,
    refundedAt: null,
    refundReason: null,
    birInvoiceNumber: null,
    birInvoiceDate: null,
    metadata: { kind: 'web_pass', paypalEnv: 'live', buyerUserId: BUYER, captureId: 'CAP1' },
    ...over,
  };
}

function setup(rows: Row[], sharing: Row[] = []) {
  const state = { ...rows[0] };
  const prisma = {
    payment: {
      findMany: jest.fn().mockImplementation(({ where }: { where: Row }) =>
        Promise.resolve(where['id'] ? sharing : rows),
      ),
      count: jest.fn().mockResolvedValueOnce(3).mockResolvedValueOnce(1),
      findFirst: jest.fn().mockResolvedValue(rows[0] ?? null),
      findUniqueOrThrow: jest.fn().mockImplementation(() => Promise.resolve(state)),
      update: jest.fn().mockImplementation(({ data }: { data: Row }) => Promise.resolve(Object.assign(state, data))),
    },
    user: {
      findMany: jest.fn().mockResolvedValue([{ id: BUYER, fullName: 'Ana Cruz', email: 'ana@example.com' }]),
    },
  };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  return { service: new WebPassSalesService(prisma as never, audit as never), prisma, audit };
}

describe('WebPassSalesService', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-24T04:00:00Z') }));
  afterEach(() => jest.useRealTimers());

  describe('list', () => {
    it('defaults to paid sales without an invoice, oldest first', async () => {
      const { service, prisma } = setup([sale()]);
      const res = await service.list({});
      expect(prisma.payment.findMany.mock.calls[0][0]).toMatchObject({
        where: { provider: 'paypal', status: { in: ['succeeded', 'refunded'] }, birInvoiceNumber: null },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      expect(res.meta).toEqual({ nextCursor: null, counts: { toInvoice: 3, unfinished: 1 } });
      expect(res.data[0]).toMatchObject({
        buyerName: 'Ana Cruz',
        buyerEmail: 'ana@example.com',
        accountName: 'Cruz Law',
        status: 'paid',
        isTest: false,
        paypalCaptureId: 'CAP1',
      });
    });

    it('never lists abandoned or failed checkouts', async () => {
      const { service, prisma } = setup([]);
      await service.list({ view: 'all' });
      expect(prisma.payment.findMany.mock.calls[0][0].where.status.in).toEqual(['succeeded', 'refunded', 'processing']);
    });

    it('flags a buyer who paid but has no access', async () => {
      const { service } = setup([sale({ status: 'processing', paidAt: null })]);
      const res = await service.list({ view: 'unfinished' });
      expect(res.data[0]).toMatchObject({ status: 'unfinished', moneyReceived: true });
    });

    it('does not claim money was received while PayPal is still clearing it', async () => {
      const { service } = setup([sale({ status: 'processing', paidAt: null, metadata: { kind: 'web_pass' } })]);
      const res = await service.list({ view: 'unfinished' });
      expect(res.data[0]).toMatchObject({ moneyReceived: false, buyerName: null });
    });

    it('pages without repeating the cursor sale', async () => {
      const { service, prisma } = setup([sale({ id: 'a' }), sale({ id: 'b' }), sale({ id: 'c' })]);
      const res = await service.list({ cursor: 'a', limit: 1 });
      expect(prisma.payment.findMany.mock.calls[0][0]).toMatchObject({ take: 3, cursor: { id: 'a' } });
      expect(res.data.map((s) => s.id)).toEqual(['b']);
      expect(res.meta.nextCursor).toBe('b');
    });

    it('does not skip a sale when the cursor sale was invoiced meanwhile', async () => {
      const { service } = setup([sale({ id: 'b' }), sale({ id: 'c' })]);
      const res = await service.list({ cursor: 'a', limit: 1 });
      expect(res.data.map((s) => s.id)).toEqual(['b']);
      expect(res.meta.nextCursor).toBe('b');
    });
  });

  describe('recordInvoice', () => {
    it('saves the number and date and audits it', async () => {
      const { service, prisma, audit } = setup([sale()]);
      const res = await service.recordInvoice('pay-1', { invoiceNumber: '0001', invoiceDate: '2026-12-21' }, ADMIN);
      expect(prisma.payment.update).toHaveBeenCalledWith({
        where: { id: 'pay-1' },
        data: { birInvoiceNumber: '0001', birInvoiceDate: new Date('2026-12-21T00:00:00Z') },
      });
      expect(res).toMatchObject({ invoiceNumber: '0001', invoiceDate: '2026-12-21' });
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'billing.web_pass.invoice_recorded', actorUserId: ADMIN, entityId: 'pay-1' }),
      );
    });

    it('allows a refunded sale', async () => {
      const { service } = setup([sale({ status: 'refunded' })]);
      const res = await service.recordInvoice('pay-1', { invoiceNumber: '2', invoiceDate: '2026-12-24' }, ADMIN);
      expect(res).toMatchObject({ status: 'refunded', invoiceNumber: '2' });
    });

    it.each([
      ['2026-12-20', /before the sale \(2026-12-21\)/],
      ['2026-12-25', /future/],
      ['2026-02-30', /does not exist/],
    ])('refuses the date %s', async (invoiceDate, message) => {
      const { service, prisma } = setup([sale()]);
      await expect(service.recordInvoice('pay-1', { invoiceNumber: '1', invoiceDate }, ADMIN)).rejects.toThrow(message);
      expect(prisma.payment.update).not.toHaveBeenCalled();
    });

    it('refuses an unfinished payment and an unknown one', async () => {
      const dto = { invoiceNumber: '1', invoiceDate: '2026-12-24' };
      await expect(
        setup([sale({ status: 'processing', paidAt: null })]).service.recordInvoice('pay-1', dto, ADMIN),
      ).rejects.toThrow(/not finished/);
      await expect(setup([]).service.recordInvoice('nope', dto, ADMIN)).rejects.toThrow('Sale not found');
    });

    describe('a number already used', () => {
      const dto = { invoiceNumber: '0007', invoiceDate: '2026-12-21' };
      const other = {
        amount: 49900,
        paidAt: new Date('2026-12-21T03:00:00Z'),
        birInvoiceDate: new Date('2026-12-21T00:00:00Z'),
      };

      it('may be shared by same-day sales under 500 pesos', async () => {
        const { service } = setup([sale({ amount: 49900 })], [other]);
        await expect(service.recordInvoice('pay-1', dto, ADMIN)).resolves.toMatchObject({ invoiceNumber: '0007' });
      });

      it.each([
        ['this sale is 500 pesos or more', { amount: 50000 }, {}],
        ['the other sale is 500 pesos or more', { amount: 49900 }, { amount: 50000 }],
        ['the other sale was on another day', { amount: 49900 }, { paidAt: new Date('2026-12-20T03:00:00Z') }],
        ['the invoice date differs', { amount: 49900 }, { birInvoiceDate: new Date('2026-12-22T00:00:00Z') }],
      ])('is refused when %s', async (_why, mine, theirs) => {
        const { service, prisma } = setup([sale(mine)], [{ ...other, ...theirs }]);
        await expect(service.recordInvoice('pay-1', dto, ADMIN)).rejects.toThrow(/already recorded/);
        expect(prisma.payment.update).not.toHaveBeenCalled();
      });
    });
  });

  it('clears a mistaken entry and keeps the old number in the audit log', async () => {
    const { service, audit } = setup([
      sale({ birInvoiceNumber: '0009', birInvoiceDate: new Date('2026-12-22T00:00:00Z') }),
    ]);
    const res = await service.clearInvoice('pay-1', ADMIN);
    expect(res).toMatchObject({ invoiceNumber: null, invoiceDate: null });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'billing.web_pass.invoice_cleared',
        metadata: { previousInvoiceNumber: '0009', previousInvoiceDate: '2026-12-22' },
      }),
    );
  });
});

describe('web pass sales DTOs', () => {
  const invoice = (body: Row) => validate(plainToInstance(RecordPassInvoiceDto, body));

  it('trims the number and accepts booklet formats', async () => {
    const dto = plainToInstance(RecordPassInvoiceDto, { invoiceNumber: ' SI-000123 ', invoiceDate: '2026-12-24' });
    expect(dto.invoiceNumber).toBe('SI-000123');
    expect(await validate(dto)).toHaveLength(0);
  });

  it.each([{ invoiceNumber: '' }, { invoiceNumber: '<b>1' }, { invoiceNumber: 5 }, { invoiceDate: '12/24/2026' }])(
    'rejects %j',
    async (bad) => {
      expect(await invoice({ invoiceNumber: '1', invoiceDate: '2026-12-24', ...bad })).not.toHaveLength(0);
    },
  );

  it('rejects an unknown view', async () => {
    expect(await validate(plainToInstance(ListWebPassSalesDto, { view: 'pending' }))).not.toHaveLength(0);
  });
});
