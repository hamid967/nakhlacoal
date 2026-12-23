// Create a Moyasar payment session for an order.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { callerUserId, isStaffOrInternal } from '../_shared/auth.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MOYASAR_API = 'https://api.moyasar.com/v1';
const SITE_ORIGIN = 'https://alnakhlacoal.com';

interface Body {
  order_id: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const body: Body = await req.json();
    if (!body?.order_id || typeof body.order_id !== 'string') {
      return json({ error: 'order_id required' }, 400);
    }

    const secret = Deno.env.get('MOYASAR_SECRET_KEY');
    if (!secret) return json({ error: 'MOYASAR_SECRET_KEY not configured' }, 500);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceKey);

    const { data: order, error: orderErr } = await admin
      .from('orders')
      .select('id, user_id, grand_total_sar, status, payment_status')
      .eq('id', body.order_id)
      .single();

    if (orderErr || !order) return json({ error: 'order_not_found' }, 404);
    const staff = await isStaffOrInternal(req);
    if (!staff) {
      const uid = await callerUserId(req);
      if (!uid || uid !== order.user_id) return json({ error: 'forbidden' }, 403);
      // Checkout totals are computed in the browser, so they are not trusted:
      // a customer can only pay once staff has confirmed the order and its price.
      if (!['confirmed', 'awaiting_payment'].includes(order.status)) {
        return json({ error: 'order_not_confirmed' }, 409);
      }
    }
    if (order.payment_status === 'paid') return json({ error: 'already_paid' }, 400);
    if (!order.grand_total_sar || Number(order.grand_total_sar) <= 0) {
      return json({ error: 'invalid_amount' }, 400);
    }

    const callback = `${SITE_ORIGIN}/checkout/success?order=${order.id}`;

    const amountHalalas = Math.round(Number(order.grand_total_sar) * 100);

    const authHeader = 'Basic ' + btoa(secret + ':');
    // Hosted Moyasar invoice page: the card form never touches our site.
    const invoicePayload = {
      amount: amountHalalas,
      currency: 'SAR',
      description: `طلب فحم النخلة #${order.id.slice(0, 8)}`,
      callback_url: callback,
      success_url: callback,
      back_url: `${SITE_ORIGIN}/checkout/failed?order=${order.id}`,
      metadata: {
        order_id: order.id,
      },
    };

    const res = await fetch(`${MOYASAR_API}/invoices`, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invoicePayload),
    });

    const providerResponse = await res.json();

    if (!res.ok) {
      await admin.from('payments').insert({
        order_id: order.id,
        provider: 'moyasar',
        amount_sar: order.grand_total_sar,
        status: 'failed',
        failure_reason: providerResponse?.message || 'moyasar_error',
        raw_response: providerResponse,
      });
      return json({ error: 'moyasar_error' }, 502);
    }

    await admin.from('payments').insert({
      order_id: order.id,
      provider: 'moyasar',
      provider_ref: providerResponse.id,
      amount_sar: order.grand_total_sar,
      status: 'initiated',
      raw_response: providerResponse,
    });

    await admin
      .from('orders')
      .update({ payment_status: 'awaiting_payment', status: 'awaiting_payment' })
      .eq('id', order.id);

    return json({
      payment_id: providerResponse.id,
      redirect_url: providerResponse.url,
      status: providerResponse.status,
    });
  } catch (e) {
    console.error('[payments-create-session]', e);
    return json({ error: 'internal' }, 500);
  }
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}
