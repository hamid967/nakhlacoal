import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { z } from 'zod';

export interface AdminSessionClaims {
  sub: string;
  roles: Array<'admin' | 'super_admin'>;
  exp: number;
  jti: string;
}

interface StoredAdminHash {
  usernameNormalized: string;
  usernameDisplay: string;
  saltHex: string;
  hashHex: string;
}

const USERNAME_RE = /^[A-Za-z0-9._@-]{3,80}$/;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_FAILURES = 10;

const setupSchema = z.object({
  username: z.string().trim().regex(USERNAME_RE, 'invalid_username'),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  username: z.string().trim().min(3).max(80),
  password: z.string().min(6).max(72),
});

// Signing secret: read from process.env with a per-process random fallback (never logged or written to disk).
const fallbackSigningSecret = crypto.randomBytes(32);
function getSigningKey(): Buffer {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  return fallbackSigningSecret;
}

// One-time claimed first-run admin credential hash (in-memory only; overridden whenever process.env secrets are set).
let claimedAdmin: StoredAdminHash | null = null;
const revokedTokens = new Set<string>();
const failedLoginBuckets = new Map<string, { count: number; resetAt: number }>();

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (username && password) {
    return { username, password };
  }
  return null;
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
}

function safeEqualUtf8(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const bufB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(username: string): { token: string; claims: AdminSessionClaims } {
  const claims: AdminSessionClaims = {
    sub: username,
    roles: ['admin', 'super_admin'],
    exp: Date.now() + SESSION_TTL_MS,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sigB64}`, claims };
}

export function verifyAdminToken(token: string): AdminSessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AdminSessionClaims;
    if (!claims?.sub || !claims?.jti || typeof claims.exp !== 'number') return null;
    if (Date.now() > claims.exp) return null;
    if (revokedTokens.has(claims.jti)) return null;
    return claims;
  } catch {
    return null;
  }
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const bucket = failedLoginBuckets.get(clientKey);
  if (!bucket) return false;
  if (now > bucket.resetAt) {
    failedLoginBuckets.delete(clientKey);
    return false;
  }
  return bucket.count >= RATE_LIMIT_MAX_FAILURES;
}

function recordFailedLogin(clientKey: string): void {
  const now = Date.now();
  const bucket = failedLoginBuckets.get(clientKey);
  if (!bucket || now > bucket.resetAt) {
    failedLoginBuckets.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    bucket.count += 1;
  }
}

function clearFailedLogin(clientKey: string): void {
  failedLoginBuckets.delete(clientKey);
}

export function handleAdminAuthStatus(_req: Request, res: Response): void {
  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    res.json({ configured: true, source: 'env' });
    return;
  }
  if (claimedAdmin) {
    res.json({ configured: true, source: 'setup' });
    return;
  }
  res.json({ configured: false, source: 'none' });
}

export function handleAdminAuthSetup(req: Request, res: Response): void {
  // Atomically locked once process.env credentials are set OR a first-run admin has already been claimed.
  if (getEnvAdminCredentials() || claimedAdmin) {
    res.status(409).json({
      code: 'ALREADY_CONFIGURED',
      error: 'تم إعداد حساب الإدارة مسبقاً. يرجى تسجيل الدخول مباشرة.',
    });
    return;
  }

  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      code: 'INVALID_INPUT',
      error: 'يرجى إدخال اسم مستخدم صالح (3 أحرف على الأقل) وكلمة مرور لا تقل عن 8 أحرف.',
    });
    return;
  }

  const { username, password } = parsed.data;
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = hashPasswordScrypt(password, saltHex);

  claimedAdmin = {
    usernameNormalized: username.toLowerCase(),
    usernameDisplay: username,
    saltHex,
    hashHex,
  };

  const { token, claims } = signToken(username);
  res.status(201).json({
    ok: true,
    token,
    username: claims.sub,
    roles: claims.roles,
    expiresAt: claims.exp,
  });
}

export function handleAdminAuthLogin(req: Request, res: Response): void {
  const clientKey = getClientKey(req);
  if (isRateLimited(clientKey)) {
    res.status(429).json({
      code: 'RATE_LIMITED',
      error: 'محاولات دخول كثيرة. يرجى الانتظار بضع دقائق ثم المحاولة مجدداً.',
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      code: 'INVALID_INPUT',
      error: 'اسم المستخدم أو كلمة المرور غير صالحة.',
    });
    return;
  }

  const inputUserNorm = parsed.data.username.toLowerCase();
  const inputPass = parsed.data.password;

  // Configured process.env credentials always take precedence over any claimed fallback hash.
  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    const userMatch = safeEqualUtf8(inputUserNorm, envCreds.username.toLowerCase());
    const passMatch = safeEqualUtf8(inputPass, envCreds.password);
    if (!userMatch || !passMatch) {
      recordFailedLogin(clientKey);
      res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
      });
      return;
    }

    clearFailedLogin(clientKey);
    const { token, claims } = signToken(envCreds.username);
    res.json({
      ok: true,
      token,
      username: claims.sub,
      roles: claims.roles,
      expiresAt: claims.exp,
    });
    return;
  }

  if (!claimedAdmin) {
    res.status(401).json({
      code: 'NOT_CONFIGURED',
      error: 'لم يتم إعداد حساب الإدارة بعد.',
    });
    return;
  }

  const userMatch = safeEqualUtf8(inputUserNorm, claimedAdmin.usernameNormalized);
  const derivedHex = hashPasswordScrypt(inputPass, claimedAdmin.saltHex);
  const passMatch = safeEqualHex(derivedHex, claimedAdmin.hashHex);

  if (!userMatch || !passMatch) {
    recordFailedLogin(clientKey);
    res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      error: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    });
    return;
  }

  clearFailedLogin(clientKey);
  const { token, claims } = signToken(claimedAdmin.usernameDisplay);
  res.json({
    ok: true,
    token,
    username: claims.sub,
    roles: claims.roles,
    expiresAt: claims.exp,
  });
}

export function handleAdminAuthMe(req: Request, res: Response): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = token ? verifyAdminToken(token) : null;
  if (!claims) {
    res.status(401).json({ authenticated: false });
    return;
  }
  res.json({
    authenticated: true,
    username: claims.sub,
    roles: claims.roles,
    expiresAt: claims.exp,
  });
}

export function handleAdminAuthLogout(req: Request, res: Response): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = token ? verifyAdminToken(token) : null;
  if (claims) {
    revokedTokens.add(claims.jti);
  }
  res.json({ ok: true });
}
