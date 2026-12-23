-- Customers insert their own orders straight from the browser. RLS checks *who*
-- owns the row but not *what* is in it, so a customer could insert an order that
-- is already "paid" or "completed" (which also awards loyalty points).
-- Force server-owned columns to safe values unless the caller is staff.
CREATE OR REPLACE FUNCTION public.guard_customer_order_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- service_role, cron and SQL editor calls are trusted
  IF COALESCE(auth.role(), '') NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role::text IN ('admin', 'super_admin', 'manager', 'sales', 'sales_rep')
  ) THEN
    RETURN NEW;
  END IF;

  NEW.status         := 'new';
  NEW.payment_status := 'unpaid';
  NEW.paid_at        := NULL;
  NEW.vat_rate       := 0.15;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_customer_order_insert() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS a_guard_customer_order_insert ON public.orders;
CREATE TRIGGER a_guard_customer_order_insert
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_customer_order_insert();
