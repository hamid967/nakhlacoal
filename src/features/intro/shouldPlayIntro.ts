/**
 * Intro gate — decides, before anything heavy is imported, whether the home
 * intro plays and in which form. Kept tiny and dependency-free.
 *
 *   'none' → render nothing (bots, automation, ?nointro, seen recently, hidden tab, not "/")
 *   'css'  → still version with a CSS-drawn disc (reduced motion, data saver, slow net, low-end, no WebGL)
 *   '3d'   → burning charcoal disc drawn by a small WebGL shader
 *
 * QA override: `/?intro=3d` or `/?intro=css` forces a mode (still home-only).
 * It bypasses the bot/automation and "seen" checks so headless screenshots work;
 * it is harmless for real visitors.
 */
export type IntroMode = 'none' | 'css' | '3d';

export const INTRO_STORAGE_KEY = 'pc-intro-v5';
const SEEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const BOT_UA = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|whatsapp|telegram|discord|embedly|pingdom|gtmetrix|pagespeed/i;

type NavExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function seenRecently(now: number): boolean {
  try {
    const raw = window.localStorage.getItem(INTRO_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && now - ts >= 0 && now - ts < SEEN_TTL_MS;
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

export function shouldPlayIntro(now: number = Date.now()): IntroMode {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'none';
  if (window.location.pathname !== '/') return 'none';

  const params = new URLSearchParams(window.location.search);
  if (params.has('nointro')) return 'none';

  const forced = params.get('intro');
  if (forced === '3d' || forced === 'css') return forced;

  const nav = navigator as NavExtras;
  if (nav.webdriver || BOT_UA.test(nav.userAgent || '')) return 'none';
  if (document.visibilityState === 'hidden') return 'none';
  if (seenRecently(now)) return 'none';

  if (prefersReducedMotion()) return 'css';
  const conn = nav.connection;
  if (conn?.saveData || /(^|-)(2g|3g)$/.test(conn?.effectiveType || '')) return 'css';
  const cores = nav.hardwareConcurrency || 0;
  // deviceMemory is Chromium-only; when unknown (Safari/Firefox) don't treat the device as low-end.
  const mem = nav.deviceMemory ?? Infinity;
  if (cores > 0 && cores <= 4 && mem <= 4) return 'css';
  if (!hasWebGL()) return 'css';
  return '3d';
}

export function markIntroSeen(now: number = Date.now()): void {
  try {
    window.localStorage.setItem(INTRO_STORAGE_KEY, String(now));
  } catch {
    /* storage unavailable (private mode / blocked) — ignore */
  }
}
