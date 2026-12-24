'use client';

import { useState } from 'react';

import { PermissionGate } from '@/components/layout/permission-gate';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useAdminPassSales,
  useClearPassInvoice,
  useRecordPassInvoice,
  type PassSale,
  type PassSalesView,
} from '@/features/billing/hooks/use-admin-pass-sales';
import { formatPHP } from '@/features/billing/types';
import { ApiClientError } from '@/lib/api-client';

const ADMIN_BILLING = ['admin:billing'];

const VIEWS: { value: PassSalesView; label: string; empty: string }[] = [
  { value: 'to_invoice', label: 'Needs invoice', empty: 'Every sale has an invoice recorded.' },
  { value: 'invoiced', label: 'Invoiced', empty: 'No invoices recorded yet.' },
  { value: 'unfinished', label: 'Unfinished', empty: 'No unfinished payments.' },
  { value: 'all', label: 'All', empty: 'No pass sales yet.' },
];

/** Website pass sales, with the details needed to write each paper invoice. */
export default function PassSalesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Pass sales</h1>
        <p className="text-muted-foreground text-sm">
          Passes bought on the website through PayPal. Write the registered paper invoice, then
          record its number here. App Store and Google Play purchases are not listed.
        </p>
      </div>
      <PermissionGate
        permissions={ADMIN_BILLING}
        hideWhileLoading={false}
        fallback={<p className="text-muted-foreground text-sm">You need the admin:billing permission.</p>}
      >
        <PassSalesList />
      </PermissionGate>
    </div>
  );
}

function PassSalesList() {
  const [view, setView] = useState<PassSalesView>('to_invoice');
  const [editing, setEditing] = useState<PassSale | null>(null);
  const query = useAdminPassSales(view);

  const sales = query.data?.pages.flatMap((page) => page.data) ?? [];
  const counts = query.data?.pages[0]?.meta.counts;
  const countFor: Partial<Record<PassSalesView, number>> = {
    to_invoice: counts?.toInvoice,
    unfinished: counts?.unfinished,
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <CardTitle>Sales</CardTitle>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Show">
          {VIEWS.map(({ value, label }) => (
            <Button
              key={value}
              size="sm"
              variant={value === view ? 'default' : 'outline'}
              aria-pressed={value === view}
              onClick={() => setView(value)}
            >
              {label}
              {countFor[value] ? ` (${countFor[value]})` : ''}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isLoading && <Skeleton className="h-24 w-full" />}
        {query.isError && <p className="text-destructive text-sm">Could not load the sales.</p>}
        {query.isSuccess && sales.length === 0 && (
          <p className="text-muted-foreground py-6 text-center text-sm">
            {VIEWS.find((v) => v.value === view)?.empty}
          </p>
        )}
        <ul className="divide-y">
          {sales.map((sale) => (
            <SaleRow key={sale.id} sale={sale} onEdit={() => setEditing(sale)} />
          ))}
        </ul>
        {query.hasNextPage && (
          <Button
            variant="outline"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </CardContent>
      {editing && <InvoiceDialog sale={editing} onClose={() => setEditing(null)} />}
    </Card>
  );
}

function SaleRow({ sale, onEdit }: { sale: PassSale; onEdit: () => void }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-4">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{sale.buyerName ?? 'Unknown buyer'}</span>
          <span className="text-muted-foreground text-sm break-all">{sale.buyerEmail}</span>
          {sale.isTest && <Badge variant="outline">Test payment</Badge>}
          {sale.status === 'refunded' && (
            <Badge variant="destructive">
              {sale.refundReason === 'chargeback' ? 'Payment reversed' : 'Refunded'}
            </Badge>
          )}
          {sale.status === 'paid' && sale.refundedAmount ? (
            <Badge variant="secondary">Partly refunded {formatPHP(sale.refundedAmount)}</Badge>
          ) : null}
        </div>
        <p className="text-sm">
          1 × {sale.description} · <span className="font-medium">{formatPHP(sale.amount)}</span>
        </p>
        <p className="text-muted-foreground text-xs">
          {sale.status === 'unfinished' ? 'Started' : 'Sold'} {formatManila(sale.soldAt)} · Account:{' '}
          {sale.accountName}
        </p>
        <p className="text-muted-foreground text-xs break-all">
          PayPal order {sale.paypalOrderId}
          {sale.paypalCaptureId ? ` · Transaction ${sale.paypalCaptureId}` : ''}
        </p>
        {sale.status === 'unfinished' && (
          <p className={sale.moneyReceived ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'}>
            {sale.moneyReceived
              ? 'The buyer paid but the pass is not active. This needs attention.'
              : 'PayPal is still clearing this payment. Do not invoice it yet.'}
          </p>
        )}
        {sale.invoiceNumber && (
          <p className="text-sm">
            Invoice <span className="font-medium">{sale.invoiceNumber}</span>
            {sale.invoiceDate ? `, dated ${sale.invoiceDate}` : ''}
          </p>
        )}
      </div>
      {sale.status !== 'unfinished' && (
        <Button size="sm" variant={sale.invoiceNumber ? 'outline' : 'default'} onClick={onEdit}>
          {sale.invoiceNumber ? 'Edit invoice' : 'Record invoice'}
        </Button>
      )}
    </li>
  );
}

function InvoiceDialog({ sale, onClose }: { sale: PassSale; onClose: () => void }) {
  const today = manilaDay(new Date());
  const [invoiceNumber, setInvoiceNumber] = useState(sale.invoiceNumber ?? '');
  const [invoiceDate, setInvoiceDate] = useState(sale.invoiceDate ?? today);
  const record = useRecordPassInvoice();
  const clear = useClearPassInvoice();
  const busy = record.isPending || clear.isPending;
  const error = record.error ?? clear.error;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            clear.reset();
            record.mutate(
              { id: sale.id, invoiceNumber: invoiceNumber.trim(), invoiceDate },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogHeader>
            <DialogTitle>{sale.invoiceNumber ? 'Edit invoice' : 'Record invoice'}</DialogTitle>
            <DialogDescription>
              {sale.buyerName ?? 'Unknown buyer'}, {formatPHP(sale.amount)}. Enter what is written on
              the paper invoice. This does not create or send one.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="invoice-number">Invoice number</Label>
            <Input
              id="invoice-number"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              maxLength={50}
              autoComplete="off"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invoice-date">Invoice date</Label>
            <Input
              id="invoice-date"
              type="date"
              value={invoiceDate}
              min={manilaDay(new Date(sale.soldAt))}
              max={today}
              onChange={(e) => setInvoiceDate(e.target.value)}
              required
            />
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                {error instanceof ApiClientError ? error.message : 'Could not save. Please try again.'}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            {sale.invoiceNumber && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  record.reset();
                  clear.mutate(sale.id, { onSuccess: onClose });
                }}
              >
                Remove invoice
              </Button>
            )}
            <Button type="submit" disabled={busy || !invoiceNumber.trim()}>
              {record.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function formatManila(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    dateStyle: 'long',
    timeStyle: 'short',
  });
}

/** Calendar day in Manila, YYYY-MM-DD. */
function manilaDay(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
}
