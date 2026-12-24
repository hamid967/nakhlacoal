// WhatsApp Business Cloud API webhook receiver.
// - Verifies Meta subscription challenge on GET.
// - Requires a valid X-Hub-Signature-256 HMAC (META_APP_SECRET must be set).
// - Ingests inbound messages and outbound delivery/read statuses into
//   whatsapp_conversations + whatsapp_messages.
// Runs with verify_jwt=false (Meta cannot send Supabase JWT).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const VERIFY_TOKEN = Deno.env.get('META_WABA_VERIFY_TOKEN') ?? '';
const APP_SECRET = Deno.env.get('META_APP_SECRET') ?? '';

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyMetaSignature(rawBody: string, sigHeader: string | null): Promise<boolean> {
  // Fail closed: without the app secret nothing proves the request came from Meta.
  if (!APP_SECRET) return false;
  if (!sigHeader || !sigHeader.startsWith('sha256=')) return false;
  const expectedHex = sigHeader.slice('sha256='.length).toLowerCase();
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(APP_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const computedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return timingSafeEqualHex(computedHex, expectedHex);
}

const VALID_STATUSES = new Set(['sent', 'delivered', 'read', 'failed']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  // Meta verification handshake
  if (req.method === 'GET') {
    if (!VERIFY_TOKEN) {
      return new Response('webhook_not_configured', { status: 503 });
    }
    const u = new URL(req.url);
    const mode = u.searchParams.get('hub.mode');
    const token = u.searchParams.get('hub.verify_token');
    const challenge = u.searchParams.get('hub.challenge');
    if (mode === 'subscribe' && token && timingSafeEqualHex(token, VERIFY_TOKEN) && challenge) {
      return new Response(challenge, { status: 200 });
    }
    return new Response('forbidden', { status: 403 });
  }

  if (req.method !== 'POST') {
    return new Response('method not allowed', { status: 405, headers: corsHeaders });
  }

  const rawBody = await req.text();
  const sigOk = await verifyMetaSignature(rawBody, req.headers.get('X-Hub-Signature-256'));
  if (!sigOk) {
    return new Response(JSON.stringify({ error: 'invalid_signature' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);
  try {
    const payload = JSON.parse(rawBody);
    const entries = payload?.entry ?? [];
    for (const e of entries) {
      for (const change of e.changes ?? []) {
        const value = change.value ?? {};

        // 1) Process inbound messages
        for (const msg of value.messages ?? []) {
          const phone = String(msg.from ?? '').replace(/\D/g, '');
          if (!phone) continue;
          const body: string =
            msg.text?.body ??
            msg.button?.text ??
            msg.interactive?.button_reply?.title ??
            msg.interactive?.list_reply?.title ??
            '[media]';
          const waId: string | null = msg.id ?? null;

          const { data: existing } = await supabase
            .from('whatsapp_conversations')
            .select('id, unread_count')
            .eq('customer_phone', phone)
            .maybeSingle();

          const nextUnread = (existing?.unread_count ?? 0) + 1;

          const { data: conv } = await supabase
            .from('whatsapp_conversations')
            .upsert(
              {
                customer_phone: phone,
                last_message_at: new Date().toISOString(),
                last_message_preview: body.slice(0, 140),
                status: 'open',
                unread_count: nextUnread,
              },
              { onConflict: 'customer_phone' },
            )
            .select('id')
            .single();
          if (!conv) continue;

          await supabase.from('whatsapp_messages').insert({
            conversation_id: conv.id,
            direction: 'inbound',
            body,
            wa_message_id: waId,
            status: 'delivered',
          });
        }

        // 2) Process outbound delivery & read receipts from Meta
        for (const st of value.statuses ?? []) {
          const waId = typeof st?.id === 'string' ? st.id : '';
          const nextStatus = typeof st?.status === 'string' ? st.status : '';
          if (!waId || !VALID_STATUSES.has(nextStatus)) continue;

          const errInfo =
            nextStatus === 'failed' && Array.isArray(st.errors) && st.errors[0]
              ? `[${st.errors[0].code ?? ''}] ${st.errors[0].title ?? st.errors[0].message ?? 'failed'}`.slice(0, 500)
              : null;

          await supabase
            .from('whatsapp_messages')
            .update({
              status: nextStatus,
              ...(errInfo ? { error: errInfo } : {}),
            })
            .eq('wa_message_id', waId);
        }
      }
    }
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[whatsapp-webhook]', err);
    return new Response(JSON.stringify({ error: 'invalid_payload' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
