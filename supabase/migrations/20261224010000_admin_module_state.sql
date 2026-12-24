-- Enterprise Admin Shared State & Audit Trail Migration
-- Date: 2026-12-24
-- Purpose: Replace localStorage persistence for admin modules (categories, suppliers,
--          certificates, quality, export) with strict RBAC/RLS Supabase storage,
--          optimistic concurrency control, and activity_log audit entries.

BEGIN;

CREATE TABLE IF NOT EXISTS public.admin_module_state (
  module_key text PRIMARY KEY CHECK (module_key ~ '^[a-z0-9_-]{2,64}$'),
  payload jsonb NOT NULL DEFAULT '[]'::jsonb,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

COMMENT ON TABLE public.admin_module_state IS
  'Authoritative server-side JSONB state for enterprise admin modules (zero localStorage persistence).';

ALTER TABLE public.admin_module_state ENABLE ROW LEVEL SECURITY;

-- Strict RBAC: only authenticated admin / super_admin may read or mutate.
DROP POLICY IF EXISTS admin_module_state_select ON public.admin_module_state;
CREATE POLICY admin_module_state_select
  ON public.admin_module_state
  FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS admin_module_state_insert ON public.admin_module_state;
CREATE POLICY admin_module_state_insert
  ON public.admin_module_state
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS admin_module_state_update ON public.admin_module_state;
CREATE POLICY admin_module_state_update
  ON public.admin_module_state
  FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'super_admin')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS admin_module_state_delete ON public.admin_module_state;
CREATE POLICY admin_module_state_delete
  ON public.admin_module_state
  FOR DELETE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
  );

-- Explicit deny for anon (belt-and-suspenders alongside default deny with RLS enabled).
REVOKE ALL ON public.admin_module_state FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_module_state TO authenticated;

-- Optimistic concurrency save RPC with audit logging.
CREATE OR REPLACE FUNCTION public.save_admin_module_state(
  _module_key text,
  _payload jsonb,
  _expected_version integer DEFAULT NULL
)
RETURNS public.admin_module_state
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing public.admin_module_state%ROWTYPE;
  v_saved public.admin_module_state%ROWTYPE;
  v_count integer;
BEGIN
  IF v_uid IS NULL OR NOT (
    public.has_role(v_uid, 'admin')
    OR public.has_role(v_uid, 'super_admin')
  ) THEN
    RAISE EXCEPTION 'forbidden: admin role required' USING ERRCODE = '42501';
  END IF;

  IF _module_key IS NULL OR _module_key !~ '^[a-z0-9_-]{2,64}$' THEN
    RAISE EXCEPTION 'invalid module_key' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(_payload) <> 'array' AND jsonb_typeof(_payload) <> 'object' THEN
    RAISE EXCEPTION 'payload must be a json array or object' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_existing
  FROM public.admin_module_state
  WHERE module_key = _module_key
  FOR UPDATE;

  IF FOUND THEN
    IF _expected_version IS NOT NULL AND v_existing.version <> _expected_version THEN
      RAISE EXCEPTION 'version_conflict: expected %, current %', _expected_version, v_existing.version
        USING ERRCODE = '40001';
    END IF;

    UPDATE public.admin_module_state
    SET payload = _payload,
        version = v_existing.version + 1,
        updated_at = now(),
        updated_by = v_uid
    WHERE module_key = _module_key
    RETURNING * INTO v_saved;
  ELSE
    IF _expected_version IS NOT NULL AND _expected_version <> 0 THEN
      RAISE EXCEPTION 'version_conflict: expected %, current 0', _expected_version
        USING ERRCODE = '40001';
    END IF;

    INSERT INTO public.admin_module_state (module_key, payload, version, updated_at, updated_by)
    VALUES (_module_key, _payload, 1, now(), v_uid)
    RETURNING * INTO v_saved;
  END IF;

  v_count := CASE
    WHEN jsonb_typeof(_payload) = 'array' THEN jsonb_array_length(_payload)
    ELSE 1
  END;

  -- Record audit entry (defensive check in case activity_log columns differ across environments)
  BEGIN
    INSERT INTO public.activity_log (user_id, action, entity_type, entity_id, details)
    VALUES (
      v_uid,
      'admin_module_state.save',
      'admin_module_state',
      _module_key,
      jsonb_build_object(
        'module_key', _module_key,
        'version', v_saved.version,
        'record_count', v_count
      )
    );
  EXCEPTION WHEN undefined_column OR undefined_table THEN
    -- Ignore if legacy activity_log schema lacks optional columns in a staging snapshot.
    NULL;
  END;

  RETURN v_saved;
END;
$$;

REVOKE ALL ON FUNCTION public.save_admin_module_state(text, jsonb, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_admin_module_state(text, jsonb, integer) TO authenticated;

COMMIT;

-- ============================================================================
-- Manual Security Verification Queries (run in Supabase SQL Editor after deploy)
-- ============================================================================
-- 1) Confirm RLS is enabled on sensitive tables:
--    SELECT tablename, rowsecurity
--    FROM pg_tables
--    WHERE schemaname = 'public'
--      AND tablename IN ('admin_module_state','orders','quote_requests','payments','invoices','user_roles','activity_log');
--
-- 2) Confirm anon cannot read admin_module_state:
--    SET LOCAL ROLE anon;
--    SELECT * FROM public.admin_module_state; -- expect permission denied or 0 rows
--
-- 3) Review admin/super_admin accounts and MFA enrollment in Supabase Auth dashboard:
--    SELECT ur.user_id, ur.role, u.email
--    FROM public.user_roles ur
--    JOIN auth.users u ON u.id = ur.user_id
--    WHERE ur.role IN ('admin', 'super_admin');
