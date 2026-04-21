
-- 1. Unique barcode (already created in failed migration that partially applied? let's be safe)
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_barcode_unique ON public.products (barcode) WHERE barcode IS NOT NULL;

-- 2. Unique phone
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_phone_unique ON public.customers (phone) WHERE phone IS NOT NULL;

-- 3. Allow admins to delete customers (may already exist)
DO $$ BEGIN
  CREATE POLICY "Admins can delete customers" ON public.customers FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. discount_code_ids on invoices
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS discount_code_ids uuid[] DEFAULT '{}';

-- 5. Reservations table
CREATE TABLE IF NOT EXISTS public.reservations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text,
  details text NOT NULL,
  total_amount numeric NOT NULL DEFAULT 0,
  deposit numeric NOT NULL DEFAULT 0,
  remaining numeric GENERATED ALWAYS AS (total_amount - deposit) STORED,
  pickup_date date,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Authenticated read reservations" ON public.reservations FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Auth insert reservations" ON public.reservations FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'cashier'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Auth update reservations" ON public.reservations FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'cashier'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Admins delete reservations" ON public.reservations FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 6. Store usage table
CREATE TABLE IF NOT EXISTS public.store_usage (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id),
  quantity integer NOT NULL,
  reason text,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.store_usage ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Authenticated read store_usage" ON public.store_usage FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Auth insert store_usage" ON public.store_usage FOR INSERT TO authenticated WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
