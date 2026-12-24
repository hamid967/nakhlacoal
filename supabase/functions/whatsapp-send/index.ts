// Send a WhatsApp message (Meta-approved template or 24h session text) via Meta Cloud API.
// Also supports { action: 'status' } to verify server configuration & optionally list approved Meta templates.
// Security: requires either an authenticated staff JWT (user_roles) or internal service_role Bearer token.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'https://esm.sh/zod@3.23.8';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const WABA_TOKEN = Deno.env.get('META_WABA_TOKEN') ?? '';
const WABA_PHONE_ID = Deno.env.get('META_WABA_PHONE_ID') ?? '';
const WABA_BUSINESS_ID = Deno.env.get('META_WABA_ID') ?? '';
const GRAPH_VERSION = 'v21.0';

const ALLOWED_STAFF_ROLES = new Set([
  'admin',
  'super_admin',
  'manager',
  'sales',
  'sales_rep',
]);

const ALLOWED_LANGUAGES = [
  'ar',
  'ar_SA',
  'ar_AE',
  'ar_EG',
  'en',
  'en_US',
  'en_GB',
] as const;

const StatusSchema = z.object({
  action: z.literal('status'),
  include_templates: z.boolean().optional(),
});

const SendSchema = z
  .object({
    action: z.literal('send').optional(),
    to: z.string().regex(/^\+?\d{8,15}$/, 'invalid_phone'),
    body: z.string().min(1).max(4096).optional(),
    message: z.string().min(1).max(4096).optional(),
    template: z
      .string()
      .regex(/^[a-z0-9_]{1,512}$/, 'invalid_template_name')
      .optional(),
    language: z.enum(ALLOWED_LANGUAGES).default('ar'),
    parameters: z.array(z.string().min(1).max(1024)).max(10).optional(),
    header_parameters: z.array(z.string().min(1).max(256)).max(3).optional(),
    rendered_body: z.string().max(4096).optional(),
  })
  .refine((d) => Boolean(d.template || d.body || d.message), {
    message: 'template_or_body_required',
  });

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function sanitizeMetaParam(value: string): string {
  // Meta Cloud API rejects template body parameters with newlines, tabs, or >4 consecutive spaces.
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/ {5,}/g, '    ')
    .trim();
}

interface AuthResult {
  ok: boolean;
  status?: number;
  error?: string;
  senderId: string | null;
}

async function authorizeRequest(
  req: Request,
  adminClient: ReturnType<typeof createClient>,
): Promise<AuthResult> {
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'unauthorized', senderId: null };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'unauthorized', senderId: null };
  }

  // Allow trusted internal Edge Function calls using the service role key (e.g., automation-dispatcher).
  if (SERVICE_KEY && timingSafeEqualStr(token, SERVICE_KEY)) {
    return { ok: true, senderId: null };
  }

  if (!ANON_KEY) {
    return { ok: false, status: 500, error: 'auth_not_configured', senderId: null };
  }

  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userRes, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userRes?.user) {
    return { ok: false, status: 401, error: 'unauthorized', senderId: null };
  }

  const { data: roles, error: roleErr } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', userRes.user.id);

  if (roleErr) {
    return { ok: false, status: 403, error: 'forbidden', senderId: null };
  }

  const hasStaffRole = (roles ?? []).some((r: { role: string }) =>
    ALLOWED_STAFF_ROLES.has(r.role),
  );
  if (!hasStaffRole) {
    return { ok: false, status: 403, error: 'forbidden', senderId: null };
  }

  return { ok: true, senderId: userRes.user.id };
}

interface SyncedMetaTemplate {
  id?: string;
  name: string;
  language: string;
  category: string;
  status: string;
  body: string;
  header_text?: string;
  footer_text?: string;
  example_params?: string[];
  header_example_params?: string[];
}

async function fetchApprovedMetaTemplates(): Promise<{
  templates: SyncedMetaTemplate[];
  error?: string;
  syncedAt: string;
  pagesFetched: number;
}> {
  const syncedAt = new Date().toISOString();
  if (!WABA_TOKEN || !WABA_BUSINESS_ID) {
    return { templates: [], syncedAt, pagesFetched: 0 };
  }

  const collected: SyncedMetaTemplate[] = [];
  let pagesFetched = 0;
  const maxPages = 4;

  try {
    let nextUrl: string | null = (() => {
      const url = new URL(
        `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(WABA_BUSINESS_ID)}/message_templates`,
      );
      url.searchParams.set('status', 'APPROVED');
      url.searchParams.set('fields', 'id,name,language,category,status,components');
      url.searchParams.set('limit', '50');
      return url.toString();
    })();

    while (nextUrl && pagesFetched < maxPages) {
      pagesFetched += 1;
      const res = await fetch(nextUrl, {
        method: 'GET',
        headers: { Authorization: `Bearer ${WABA_TOKEN}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          templates: collected,
          error: json?.error?.message ?? 'meta_templates_fetch_failed',
          syncedAt,
          pagesFetched,
        };
      }

      const rows = Array.isArray(json?.data) ? json.data : [];
      for (const row of rows as Array<Record<string, unknown>>) {
        if (typeof row?.name !== 'string') continue;
        const components = Array.isArray(row.components)
          ? (row.components as Array<Record<string, unknown>>)
          : [];
        const bodyComp = components.find((c) => c.type === 'BODY');
        const headerComp = components.find((c) => c.type === 'HEADER' && c.format === 'TEXT');
        const footerComp = components.find((c) => c.type === 'FOOTER');

        const bodyExample = bodyComp?.example as { body_text?: unknown } | undefined;
        const rawExampleRow =
          Array.isArray(bodyExample?.body_text) && Array.isArray(bodyExample.body_text[0])
            ? bodyExample.body_text[0]
            : [];
        const exampleParams = rawExampleRow
          .filter((v): v is string | number => typeof v === 'string' || typeof v === 'number')
          .map((v) => String(v));

        const headerExample = headerComp?.example as { header_text?: unknown } | undefined;
        const rawHeaderExample = Array.isArray(headerExample?.header_text)
          ? headerExample.header_text
          : [];
        const headerExampleParams = rawHeaderExample
          .filter((v): v is string | number => typeof v === 'string' || typeof v === 'number')
          .map((v) => String(v));

        collected.push({
          id: typeof row.id === 'string' ? row.id : undefined,
          name: String(row.name),
          language: String(row.language ?? 'ar'),
          category: String(row.category ?? 'UTILITY'),
          status: String(row.status ?? 'APPROVED'),
          body: typeof bodyComp?.text === 'string' ? bodyComp.text : '',
          header_text: typeof headerComp?.text === 'string' ? headerComp.text : undefined,
          footer_text: typeof footerComp?.text === 'string' ? footerComp.text : undefined,
          example_params: exampleParams.length > 0 ? exampleParams : undefined,
          header_example_params: headerExampleParams.length > 0 ? headerExampleParams : undefined,
        });
      }

      const pagingNext = (json?.paging as { next?: unknown } | undefined)?.next;
      nextUrl =
        typeof pagingNext === 'string' && pagingNext.startsWith('https://graph.facebook.com/')
          ? pagingNext
          : null;
    }

    return { templates: collected, syncedAt, pagesFetched };
  } catch {
    return {
      templates: collected,
      error: 'meta_templates_network_error',
      syncedAt,
      pagesFetched,
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'method_not_allowed' }, 405);

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);
  const auth = await authorizeRequest(req, supabase);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status ?? 401);
  }

  const rawBody = await req.json().catch(() => ({}));

  // 1) Status / Sync approved Meta templates
  const statusParsed = StatusSchema.safeParse(rawBody);
  if (statusParsed.success) {
    const configured = Boolean(WABA_TOKEN && WABA_PHONE_ID);
    const templatesSyncAvailable = Boolean(WABA_TOKEN && WABA_BUSINESS_ID);
    let templates: SyncedMetaTemplate[] = [];
    let templatesError: string | undefined;
    let syncedAt: string | null = null;
    let pagesFetched = 0;

    if (statusParsed.data.include_templates && templatesSyncAvailable) {
      const synced = await fetchApprovedMetaTemplates();
      templates = synced.templates;
      templatesError = synced.error;
      syncedAt = synced.syncedAt;
      pagesFetched = synced.pagesFetched;
    }

    return jsonResponse({
      ok: true,
      configured,
      templates_sync_available: templatesSyncAvailable,
      templates,
      templates_count: templates.length,
      pages_fetched: pagesFetched,
      synced_at: syncedAt,
      templates_error: templatesError ?? null,
    });
  }

  // 2) Send template or 24h session text message
  const parsed = SendSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonResponse(
      { ok: false, error: 'validation_failed', details: parsed.error.flatten() },
      400,
    );
  }

  const {
    to,
    body,
    message,
    template,
    language,
    parameters = [],
    header_parameters = [],
    rendered_body,
  } = parsed.data;

  const phone = to.replace(/\D/g, '');
  const textBody = body ?? message;
  const displayBody = rendered_body?.trim() || textBody || (template ? `[${template}]` : '');

  if (!WABA_TOKEN || !WABA_PHONE_ID) {
    return jsonResponse(
      {
        ok: false,
        configured: false,
        error_code: 'meta_not_configured',
        error:
          'لم يتم تهيئة مفاتيح Meta Cloud API على الخادم (META_WABA_TOKEN و META_WABA_PHONE_ID).',
      },
      503,
    );
  }

  // Build Meta Cloud API v21.0 payload
  let metaPayload: Record<string, unknown>;
  if (template) {
    const components: Array<Record<string, unknown>> = [];

    const cleanedHeader = header_parameters.map(sanitizeMetaParam).filter(Boolean);
    if (cleanedHeader.length > 0) {
      components.push({
        type: 'header',
        parameters: cleanedHeader.map((text) => ({ type: 'text', text })),
      });
    }

    const cleanedBody = parameters.map(sanitizeMetaParam).filter(Boolean);
    if (cleanedBody.length > 0) {
      components.push({
        type: 'body',
        parameters: cleanedBody.map((text) => ({ type: 'text', text })),
      });
    }

    metaPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phone,
      type: 'template',
      template: {
        name: template,
        language: { code: language },
        ...(components.length > 0 ? { components } : {}),
      },
    };
  } else {
    metaPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phone,
      type: 'text',
      text: {
        preview_url: false,
        body: textBody ?? '',
      },
    };
  }

  const metaRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(WABA_PHONE_ID)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${WABA_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metaPayload),
    },
  );

  const metaJson = await metaRes.json().catch(() => ({}));
  const waMessageId: string | null = metaJson?.messages?.[0]?.id ?? null;
  const metaErrorCode: number | null = metaJson?.error?.code ?? null;
  const metaErrorMessage: string | null = metaJson?.error?.message ?? null;

  const { data: conv } = await supabase
    .from('whatsapp_conversations')
    .upsert(
      {
        customer_phone: phone,
        last_message_at: new Date().toISOString(),
        last_message_preview: displayBody.slice(0, 140),
        status: 'open',
      },
      { onConflict: 'customer_phone' },
    )
    .select('id, customer_phone, status, last_message_at, last_message_preview, unread_count')
    .single();

  let savedMessage: Record<string, unknown> | null = null;
  if (conv) {
    const { data: inserted } = await supabase
      .from('whatsapp_messages')
      .insert({
        conversation_id: conv.id,
        direction: 'outbound',
        body: displayBody,
        template_name: template ?? null,
        status: metaRes.ok ? 'sent' : 'failed',
        wa_message_id: waMessageId,
        sender_id: auth.senderId,
        error: metaRes.ok
          ? null
          : `${metaErrorCode ? `[${metaErrorCode}] ` : ''}${metaErrorMessage ?? 'Meta API rejected message'}`.slice(0, 500),
      })
      .select('id, conversation_id, direction, body, template_name, status, wa_message_id, error, created_at')
      .single();
    savedMessage = inserted;
  }

  if (!metaRes.ok) {
    return jsonResponse(
      {
        ok: false,
        error_code: 'meta_api_error',
        meta_code: metaErrorCode,
        error: metaErrorMessage ?? 'رفضت Meta Cloud API إرسال الرسالة.',
        conversation: conv ?? null,
        message: savedMessage,
      },
      502,
    );
  }

  return jsonResponse({
    ok: true,
    mode: 'live',
    wa_message_id: waMessageId,
    conversation: conv ?? null,
    message: savedMessage,
  });
});
