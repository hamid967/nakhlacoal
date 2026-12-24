import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  ALLOWED_ASSISTANT_MODELS,
  createAdminCopilotResponse,
  createAssistantStream,
  normalizeGeminiError,
} from './server/geminiAssistant.ts';
import {
  handleAdminAuthLogin,
  handleAdminAuthLogout,
  handleAdminAuthMe,
  handleAdminAuthSetup,
  handleAdminAuthStatus,
  verifyAdminToken,
} from './server/adminAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(6000),
      }),
    )
    .min(1)
    .max(40),
  model: z.enum(ALLOWED_ASSISTANT_MODELS).optional().default('gemini-helium'),
  lang: z.enum(['ar', 'en']).optional().default('ar'),
});

const adminCopilotSchema = z.object({
  question: z.string().trim().min(2).max(2000),
  model: z.enum(ALLOWED_ASSISTANT_MODELS).optional().default('gemini-helium'),
  snapshot: z.record(z.unknown()).optional(),
});

const RATE_BUCKETS = new Map<string, { count: number; resetAt: number }>();

function checkApiRateLimit(
  req: express.Request,
  res: express.Response,
  scope: string,
  maxRequests: number,
  windowMs: number,
): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' && forwarded.trim()
    ? forwarded.split(',')[0].trim()
    : req.socket.remoteAddress ?? 'unknown';
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const bucket = RATE_BUCKETS.get(key);
  if (!bucket || now > bucket.resetAt) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    res.status(429).json({
      code: 'RATE_LIMITED',
      error: 'تم تجاوز الحد المسموح من الطلبات مؤقتاً. يرجى المحاولة بعد دقيقة.',
    });
    return false;
  }
  bucket.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()');
    next();
  });
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'palm-charcoal-assistant' });
  });

  app.get('/api/admin-auth/status', handleAdminAuthStatus);
  app.post('/api/admin-auth/setup', handleAdminAuthSetup);
  app.post('/api/admin-auth/login', handleAdminAuthLogin);
  app.get('/api/admin-auth/me', handleAdminAuthMe);
  app.post('/api/admin-auth/logout', handleAdminAuthLogout);

  app.post('/api/admin/copilot', async (req, res) => {
    if (!checkApiRateLimit(req, res, 'copilot', 20, 60_000)) return;
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      res.status(401).json({ code: 'UNAUTHORIZED', error: 'يرجى تسجيل الدخول كمدير لاستخدام المساعد الذكي للإدارة.' });
      return;
    }
    // Strictly verify server-issued admin tokens (2-part HMAC tokens)
    if (bearer.split('.').length === 2 && !verifyAdminToken(bearer)) {
      res.status(401).json({ code: 'UNAUTHORIZED', error: 'انتهت جلسة الإدارة. يرجى إعادة تسجيل الدخول.' });
      return;
    }

    const parsed = adminCopilotSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'BAD_REQUEST', error: 'يرجى كتابة سؤال واضح لتحليله.' });
      return;
    }

    try {
      const result = await createAdminCopilotResponse({
        question: parsed.data.question,
        model: parsed.data.model,
        snapshot: parsed.data.snapshot,
      });
      res.json({ ok: true, answer: result.answer, model: result.model });
    } catch (err) {
      const normalized = normalizeGeminiError(err);
      console.error('[api/admin/copilot] Gemini error:', normalized.code, err instanceof Error ? err.message : err);
      res.status(normalized.status).json({ code: normalized.code, error: normalized.message });
    }
  });

  app.post('/api/assistant/chat', async (req, res) => {
    if (!checkApiRateLimit(req, res, 'assistant', 30, 60_000)) return;
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        code: 'BAD_REQUEST',
        error: 'بيانات المحادثة غير صالحة. يرجى كتابة رسالتك والمحاولة مجدداً.',
      });
      return;
    }

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    try {
      const stream = await createAssistantStream({
        messages: parsed.data.messages,
        model: parsed.data.model,
        lang: parsed.data.lang,
      });

      res.status(200);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.setHeader('X-Assistant-Model', parsed.data.model);

      let emittedChars = 0;

      for await (const event of stream) {
        if (clientClosed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedChars += event.delta.text.length;
          res.write(event.delta.text);
        }
      }

      if (!clientClosed && emittedChars === 0) {
        res.write('عذراً، لم أتمكن من توليد إجابة واضحة. يرجى إعادة صياغة سؤالك وسأساعدك فوراً.');
      }
      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      const normalized = normalizeGeminiError(err);
      console.error('[api/assistant/chat] Gemini error:', normalized.code, err instanceof Error ? err.message : err);

      if (!res.headersSent) {
        res.status(normalized.status).json({
          code: normalized.code,
          error: normalized.message,
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[palm-charcoal] server listening on http://0.0.0.0:${port} (${isProd ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('[palm-charcoal] failed to start server:', err);
  process.exit(1);
});
