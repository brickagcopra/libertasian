-- Number and date of the registered paper invoice issued for a website pass sale.
ALTER TABLE "payments"
  ADD COLUMN "bir_invoice_number" VARCHAR(50),
  ADD COLUMN "bir_invoice_date" DATE;

CREATE INDEX "idx_payments_provider_created" ON "payments"("provider", "created_at");
CREATE INDEX "idx_payments_bir_invoice_number" ON "payments"("bir_invoice_number");
