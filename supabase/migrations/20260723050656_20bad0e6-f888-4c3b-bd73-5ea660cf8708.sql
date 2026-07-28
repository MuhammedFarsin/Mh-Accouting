
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS amount_paid numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS balance_due numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid';

-- Backfill from existing advance/quantity/unit_price/discount
UPDATE public.sales
SET amount_paid = COALESCE(advance, 0),
    balance_due = GREATEST(0, (quantity * unit_price - discount) - COALESCE(advance, 0)),
    payment_status = CASE
      WHEN COALESCE(advance, 0) >= (quantity * unit_price - discount) THEN 'paid'
      WHEN COALESCE(advance, 0) > 0 THEN 'partial'
      ELSE 'unpaid'
    END
WHERE amount_paid = 0 AND balance_due = 0;

ALTER TABLE public.sales
  ADD CONSTRAINT sales_payment_status_check
  CHECK (payment_status IN ('paid','partial','unpaid'));
