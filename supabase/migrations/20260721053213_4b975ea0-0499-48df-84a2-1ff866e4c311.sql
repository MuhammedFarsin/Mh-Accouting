
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS wage_type text NOT NULL DEFAULT 'daily',
  ADD COLUMN IF NOT EXISTS daily_rate numeric NOT NULL DEFAULT 0;

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS item_name text,
  ADD COLUMN IF NOT EXISTS quantity numeric,
  ADD COLUMN IF NOT EXISTS rate numeric;
