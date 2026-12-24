// Online payments are disabled as part of the quote-only sales workflow.
// Historical payment webhooks and refund functions remain intact for past records.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  return new Response(
    JSON.stringify({
      error: 'online_payments_disabled',
      message:
        'Online payments are disabled. Please submit a quote request or coordinate payment offline with sales at +966540060085 or sale@alnakhlacoal.com.',
    }),
    {
      status: 410,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    },
  );
});
