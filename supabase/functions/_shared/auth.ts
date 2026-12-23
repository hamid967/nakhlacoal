// Caller authorization for edge functions that run with the service role.
//
// IMPORTANT: `verify_jwt = true` is NOT authorization. The public anon key is a
// valid JWT and ships in the browser bundle, so anyone can pass that check.
import { createClient } from 'npm:@supabase/supabase-js@2';

const STAFF_ROLES = ['admin', 'super_admin', 'manager', 'sales', 'sales_rep', 'accountant', 'warehouse'];
export const ADMIN_ROLES = ['admin', 'super_admin'];

export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function bearer(req: Request): string {
  return (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
}

/** Service role key, or the shared secret used by scheduled jobs. */
export function isInternalCall(req: Request): boolean {
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const token = bearer(req);
  if (service && token && safeEqual(token, service)) return true;
  const secret = Deno.env.get('INTERNAL_FUNCTION_SECRET') ?? '';
  const given = req.headers.get('x-internal-secret') ?? '';
  return secret.length >= 24 && given.length > 0 && safeEqual(given, secret);
}

/** Resolves the signed-in user id, or null for anon / invalid tokens. */
export async function callerUserId(req: Request): Promise<string | null> {
  const token = bearer(req);
  if (!token) return null;
  const anon = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
  });
  const { data, error } = await anon.auth.getUser(token);
  return error || !data?.user ? null : data.user.id;
}

/** True for internal calls and for signed-in users holding one of `roles`. */
export async function isStaffOrInternal(req: Request, roles: string[] = STAFF_ROLES): Promise<boolean> {
  if (isInternalCall(req)) return true;
  const userId = await callerUserId(req);
  if (!userId) return false;
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data, error } = await admin.from('user_roles').select('role').eq('user_id', userId);
  if (error) return false;
  return (data ?? []).some((r: { role: string }) => roles.includes(r.role));
}

export function forbidden(headers: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: 'forbidden' }), {
    status: 403,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
}
