-- Security hardening. Safe to run more than once.

-- 1) Role checks inside RLS policies run with the caller's privileges, so
--    signed-in users need EXECUTE on has_role. Migration 20260628173817 revoked
--    it and nothing in the repo restored it. anon stays without access.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- 2) Public quote form: only workflow defaults are accepted from the client.
--    Status, pricing and link columns are set by staff, whose inserts are
--    covered by quote_requests_admin_all.
DROP POLICY IF EXISTS quote_requests_public_insert ON public.quote_requests;
CREATE POLICY quote_requests_public_insert ON public.quote_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(btrim(full_name)) BETWEEN 2 AND 120
    AND length(btrim(company_name)) BETWEEN 2 AND 200
    AND length(btrim(phone)) BETWEEN 7 AND 25
    AND (user_id IS NULL OR user_id = auth.uid())
    AND status = 'new'
    AND quoted_price_sar IS NULL
    AND admin_notes IS NULL
    AND customer_id IS NULL
    AND order_id IS NULL
    AND wholesale_account_id IS NULL
    AND invited_at IS NULL
    AND reminder_sent_at IS NULL
  );

-- 3) Carts belong to the signed-in owner. The storefront keeps guest carts in
--    the browser; only the wholesale portal (signed in) uses these tables.
DROP POLICY IF EXISTS carts_owner ON public.carts;
CREATE POLICY carts_owner ON public.carts
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS ci_owner ON public.cart_items;
CREATE POLICY ci_owner ON public.cart_items
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()));

REVOKE ALL ON public.carts, public.cart_items FROM anon;
