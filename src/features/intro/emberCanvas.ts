/**
 * Procedural Canvas 2D engine for "From ember to palm".
 *
 * Timeline (driven strictly by elapsed ms from requestAnimationFrame):
 *   0.0–1.0 s  breathing warm ember glowing in the center
 *   1.0–2.4 s  golden sparks rise and gather into a palm tree (trunk → fronds)
 *   2.4–3.4 s  the spark palm gently dissolves inward into the official BrandLogo
 *   3.4–4.0 s  canvas is cleared while CSS opens the circular reveal mask
 *
 * Zero external images, zero hardcoded hex colors (reads tokens from src/index.css).
 */
import { INTRO_TIMING } from './introSlides';

export interface EmberCanvasOptions {
  canvas: HTMLCanvasElement;
  getOrigin: () => { x: number; y: number; scale: number };
}

interface HslColor {
  h: number;
  s: number;
  l: number;
}

interface Spark {
  kind: 'trunk' | 'frond' | 'ambient';
  /** Normalized coordinates relative to the palm anchor (unit ≈ logo radius * 2). */
  nx: number;
  ny: number;
  /** Subtle swirl control offset during ascent. */
  swirlX: number;
  swirlY: number;
  /** Launch window along 0..1 of the gather phase (trunk before fronds). */
  startRatio: number;
  travelRatio: number;
  size: number;
  phase: number;
  twinkleSpeed: number;
  tone: 'gold' | 'goldHi' | 'emberHi';
  /** Ambient spark drift parameters. */
  driftSpeed: number;
  driftX: number;
}

interface Palette {
  gold: HslColor;
  goldHi: HslColor;
  ember: HslColor;
  emberHi: HslColor;
  obsidian: HslColor;
}

const DEFAULT_FALLBACK_HSL: HslColor = { h: 42, s: 57, l: 56 };

function parseHslToken(raw: string): HslColor {
  const cleaned = raw.trim().replace(/,/g, ' ');
  const parts = cleaned.split(/\s+/);
  if (parts.length < 3) return DEFAULT_FALLBACK_HSL;
  const h = Number.parseFloat(parts[0]);
  const s = Number.parseFloat(parts[1]);
  const l = Number.parseFloat(parts[2]);
  if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(l)) {
    return DEFAULT_FALLBACK_HSL;
  }
  return { h, s, l };
}

function readPalette(el: Element): Palette {
  const styles = window.getComputedStyle(el);
  return {
    gold: parseHslToken(styles.getPropertyValue('--gold')),
    goldHi: parseHslToken(styles.getPropertyValue('--gold-hi')),
    ember: parseHslToken(styles.getPropertyValue('--ember')),
    emberHi: parseHslToken(styles.getPropertyValue('--ember-hi')),
    obsidian: parseHslToken(styles.getPropertyValue('--obsidian')),
  };
}

function hsla(c: HslColor, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${a.toFixed(3)})`;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

function qBezier(p0: number, p1: number, p2: number, t: number): number {
  const m = 1 - t;
  return m * m * p0 + 2 * m * t * p1 + t * t * p2;
}

/** Deterministic PRNG (Mulberry32) so the palm silhouette looks refined every play. */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildPalmSparks(isMobile: boolean): Spark[] {
  const maxCount = isMobile ? 70 : 140;
  const rng = createRng(143313025);
  const sparks: Spark[] = [];

  const trunkCount = isMobile ? 22 : 44;
  const ambientCount = isMobile ? 5 : 10;
  const frondBudget = maxCount - trunkCount - ambientCount;

  // 1. Graceful slightly curved date-palm trunk (bottom → crown)
  // Normalized space: crown ≈ (0.04, -0.22), base ≈ (-0.04, 0.72)
  for (let i = 0; i < trunkCount; i++) {
    const u = i / Math.max(1, trunkCount - 1);
    const spineX = qBezier(-0.04, 0.08, 0.015, u);
    const spineY = qBezier(0.72, 0.24, -0.22, u);
    const halfWidth = (1 - u * 0.56) * 0.078;
    // Alternate left/right edges with a soft interior bark texture
    const side = i % 3 === 0 ? (rng() - 0.5) * 0.5 : i % 2 === 0 ? 1 : -1;
    const spread = side * halfWidth * (0.65 + rng() * 0.35);

    sparks.push({
      kind: 'trunk',
      nx: spineX + spread,
      ny: spineY + (rng() - 0.5) * 0.025,
      swirlX: (rng() - 0.5) * 0.36,
      swirlY: 0.12 + rng() * 0.18,
      startRatio: u * 0.36,
      travelRatio: 0.34 + rng() * 0.12,
      size: 1.55 + (1 - u * 0.25) * 1.15 + rng() * 0.5,
      phase: rng() * Math.PI * 2,
      twinkleSpeed: 2.2 + rng() * 2.2,
      tone: rng() > 0.38 ? 'gold' : rng() > 0.25 ? 'goldHi' : 'emberHi',
      driftSpeed: 0,
      driftX: 0,
    });
  }

  // 2. Seven arching palm fronds radiating from the crown (0.015, -0.22)
  const fronds: Array<{ cx: number; cy: number; ex: number; ey: number; weight: number }> = [
    { cx: -0.34, cy: -0.58, ex: -0.82, ey: -0.14, weight: 1.0 },  // left lower
    { cx: -0.36, cy: -0.76, ex: -0.72, ey: -0.46, weight: 1.05 }, // left mid
    { cx: -0.22, cy: -0.86, ex: -0.46, ey: -0.80, weight: 0.95 }, // left upper
    { cx: 0.01, cy: -0.92, ex: 0.02, ey: -0.98, weight: 0.85 },   // center crown plume
    { cx: 0.25, cy: -0.86, ex: 0.48, ey: -0.78, weight: 0.95 },   // right upper
    { cx: 0.39, cy: -0.74, ex: 0.75, ey: -0.44, weight: 1.05 },   // right mid
    { cx: 0.36, cy: -0.56, ex: 0.84, ey: -0.12, weight: 1.0 },    // right lower
  ];

  const weightSum = fronds.reduce((acc, f) => acc + f.weight, 0);
  let allocated = 0;

  fronds.forEach((f, fIdx) => {
    const isLast = fIdx === fronds.length - 1;
    const count = isLast
      ? frondBudget - allocated
      : Math.max(4, Math.round((f.weight / weightSum) * frondBudget));
    allocated += count;

    for (let i = 0; i < count; i++) {
      const v = (i + 0.35 + rng() * 0.3) / Math.max(1, count);
      const bx = qBezier(0.015, f.cx, f.ex, v);
      const by = qBezier(-0.22, f.cy, f.ey, v);
      // Leaflets fan gently perpendicular to the frond arc near the middle
      const feather = Math.sin(v * Math.PI) * 0.075;
      const offsetX = (rng() - 0.5) * feather * 1.1;
      const offsetY = (rng() - 0.25) * feather * 1.35;

      sparks.push({
        kind: 'frond',
        nx: bx + offsetX,
        ny: by + offsetY,
        swirlX: (f.ex >= 0 ? 1 : -1) * (0.1 + rng() * 0.25),
        swirlY: 0.08 + rng() * 0.2,
        startRatio: 0.22 + v * 0.28 + (rng() - 0.5) * 0.05,
        travelRatio: 0.30 + rng() * 0.12,
        size: 1.25 + (1 - v * 0.45) * 1.2 + rng() * 0.55,
        phase: rng() * Math.PI * 2,
        twinkleSpeed: 2.6 + rng() * 2.4,
        tone: rng() > 0.35 ? 'goldHi' : rng() > 0.22 ? 'gold' : 'emberHi',
        driftSpeed: 0,
        driftX: 0,
      });
    }
  });

  // 3. Soft drifting ambient embers around the canopy for warmth
  for (let i = 0; i < ambientCount; i++) {
    sparks.push({
      kind: 'ambient',
      nx: (rng() - 0.5) * 1.15,
      ny: (rng() - 0.5) * 1.0,
      swirlX: 0,
      swirlY: 0,
      startRatio: rng() * 0.45,
      travelRatio: 0.45,
      size: 1.0 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
      twinkleSpeed: 1.8 + rng() * 2.0,
      tone: rng() > 0.45 ? 'goldHi' : 'emberHi',
      driftSpeed: 0.28 + rng() * 0.32,
      driftX: (rng() - 0.5) * 0.12,
    });
  }

  return sparks.slice(0, maxCount);
}

function drawGlowDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: HslColor,
  alpha: number,
): void {
  if (alpha <= 0.01 || radius <= 0.2) return;
  const haloR = radius * 3.1;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, haloR);
  grad.addColorStop(0, hsla(color, alpha * 0.92));
  grad.addColorStop(0.32, hsla(color, alpha * 0.38));
  grad.addColorStop(1, hsla(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hsla(color, Math.min(1, alpha * 1.05));
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
}

export function startEmberCanvas({ canvas, getOrigin }: EmberCanvasOptions): () => void {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const palette = readPalette(canvas);
  let width = 0;
  let height = 0;
  let dpr = 1;
  let disposed = false;
  let rafId = 0;

  let isMobile = window.innerWidth < 768;
  let sparks = buildPalmSparks(isMobile);

  const resize = () => {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width || window.innerWidth));
    const nextH = Math.max(1, Math.round(rect.height || window.innerHeight));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    width = nextW;
    height = nextH;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nextMobile = width < 768;
    if (nextMobile !== isMobile) {
      isMobile = nextMobile;
      sparks = buildPalmSparks(isMobile);
    }
  };

  resize();

  const onResize = () => resize();
  window.addEventListener('resize', onResize, { passive: true });

  const startTime = performance.now();

  const render = (now: number) => {
    if (disposed) return;
    const elapsed = Math.max(0, now - startTime);

    ctx.clearRect(0, 0, width, height);

    if (elapsed >= INTRO_TIMING.logoEndMs + 120) {
      return;
    }

    const { x: cx, y: cy, scale } = getOrigin();
    const sec = elapsed / 1000;

    // ── Phase 1 (0..1s): Breathing warm central ember ──────────
    const emberAppear = easeOutCubic(elapsed / 650);
    const emberPulse = 0.88 + 0.12 * Math.sin(sec * 3.1 - Math.PI / 2);
    const emberFadeToLogo =
      elapsed <= INTRO_TIMING.gatherEndMs
        ? 1
        : 1 - easeInOutCubic((elapsed - INTRO_TIMING.gatherEndMs) / 760);

    const emberOriginY = cy + scale * 0.22;
    const baseEmberR = Math.max(16, scale * 0.24) * (0.78 + 0.26 * emberPulse);

    const emberAlpha = emberAppear * emberFadeToLogo;
    if (emberAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Wide warm ambient halo
      const halo = ctx.createRadialGradient(
        cx,
        emberOriginY,
        0,
        cx,
        emberOriginY,
        baseEmberR * 4.8,
      );
      halo.addColorStop(0, hsla(palette.emberHi, 0.34 * emberAlpha * emberPulse));
      halo.addColorStop(0.32, hsla(palette.ember, 0.16 * emberAlpha));
      halo.addColorStop(0.7, hsla(palette.gold, 0.05 * emberAlpha));
      halo.addColorStop(1, hsla(palette.ember, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, emberOriginY, baseEmberR * 4.8, 0, Math.PI * 2);
      ctx.fill();

      // Breathing ember core
      const core = ctx.createRadialGradient(
        cx,
        emberOriginY,
        0,
        cx,
        emberOriginY,
        baseEmberR * 1.15,
      );
      core.addColorStop(0, hsla(palette.goldHi, 0.92 * emberAlpha));
      core.addColorStop(0.35, hsla(palette.emberHi, 0.72 * emberAlpha));
      core.addColorStop(0.72, hsla(palette.ember, 0.28 * emberAlpha));
      core.addColorStop(1, hsla(palette.ember, 0));
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, emberOriginY, baseEmberR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // ── Phase 2 (1.0–2.4s) & Phase 3 (2.4–3.4s): Sparks → Palm → Logo ─
    const gatherDur = INTRO_TIMING.gatherEndMs - INTRO_TIMING.emberEndMs;
    const dissolveDur = INTRO_TIMING.logoEndMs - INTRO_TIMING.gatherEndMs;
    const gatherGlobal = clamp01((elapsed - INTRO_TIMING.emberEndMs) / gatherDur);
    const dissolveGlobal = clamp01((elapsed - INTRO_TIMING.gatherEndMs) / dissolveDur);

    if (elapsed >= INTRO_TIMING.emberEndMs - 160 && dissolveGlobal < 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Center of the target BrandLogo (for smooth inward dissolve)
      const logoCenterX = cx;
      const logoCenterY = cy;

      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const color =
          s.tone === 'goldHi'
            ? palette.goldHi
            : s.tone === 'emberHi'
              ? palette.emberHi
              : palette.gold;

        if (s.kind === 'ambient') {
          const riseProgress = clamp01((elapsed - 200) / (INTRO_TIMING.logoEndMs - 400));
          const x = cx + s.nx * scale + Math.sin(sec * 1.1 + s.phase) * scale * 0.08 + s.driftX * riseProgress * scale;
          const y = emberOriginY + (s.ny * 0.65 - riseProgress * s.driftSpeed * 1.15) * scale;
          const env =
            Math.sin(clamp01(riseProgress) * Math.PI) *
            (1 - easeInCubic(dissolveGlobal)) *
            (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(sec * s.twinkleSpeed + s.phase)));
          drawGlowDot(ctx, x, y, s.size, color, env * 0.72);
          continue;
        }

        const localT = clamp01((gatherGlobal - s.startRatio) / s.travelRatio);
        if (localT <= 0) continue;

        const e = easeOutCubic(localT);
        const targetX = cx + s.nx * scale;
        const targetY = cy + s.ny * scale * 0.96;

        // Subtle curved swirl while climbing from the breathing ember
        const ctrlX = cx + (s.nx * 0.45 + s.swirlX) * scale;
        const ctrlY = emberOriginY - (0.15 + Math.abs(s.ny) * 0.55 + s.swirlY) * scale;

        let x = qBezier(cx, ctrlX, targetX, e);
        let y = qBezier(emberOriginY, ctrlY, targetY, e);

        // Soft alive micro-float once seated in palm silhouette
        if (localT > 0.75) {
          const breathe = (localT - 0.75) / 0.25;
          x += Math.sin(sec * 1.7 + s.phase) * 1.2 * breathe;
          y += Math.cos(sec * 1.3 + s.phase) * 1.4 * breathe;
        }

        // Dissolve inward into the official BrandLogo (2.4–3.4s)
        const dissolveDelay = s.kind === 'frond' ? 0.0 : 0.1;
        const dLocal = clamp01((dissolveGlobal - dissolveDelay) / (1 - dissolveDelay));
        const dEase = easeInOutCubic(dLocal);
        if (dLocal > 0) {
          x = x + (logoCenterX - x) * dEase;
          y = y + (logoCenterY - y) * dEase;
        }

        const twinkle = 0.76 + 0.24 * Math.sin(sec * s.twinkleSpeed + s.phase);
        const fadeIn = easeOutCubic(Math.min(1, localT * 2.2));
        const fadeOut = 1 - easeInCubic(dLocal);
        const alpha = fadeIn * fadeOut * twinkle;

        // Delicate warm ember streak while climbing rapidly
        if (localT < 0.88 && dLocal < 0.1) {
          const tailT = Math.max(0, e - 0.09);
          const tx = qBezier(cx, ctrlX, targetX, tailT);
          const ty = qBezier(emberOriginY, ctrlY, targetY, tailT);
          ctx.strokeStyle = hsla(color, alpha * 0.34);
          ctx.lineWidth = Math.max(0.8, s.size * 0.58);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
        }

        const dotRadius = s.size * (0.9 + 0.18 * (1 - localT)) * (1 - dEase * 0.35);
        drawGlowDot(ctx, x, y, dotRadius, color, alpha);
      }

      // Soft golden convergence halo right as the palm dissolves into BrandLogo
      if (dissolveGlobal > 0.08 && dissolveGlobal < 0.96) {
        const bloom = Math.sin(clamp01((dissolveGlobal - 0.08) / 0.88) * Math.PI);
        const bloomR = scale * (0.68 + bloom * 0.26);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, bloomR);
        g.addColorStop(0, hsla(palette.goldHi, 0.26 * bloom));
        g.addColorStop(0.5, hsla(palette.gold, 0.1 * bloom));
        g.addColorStop(1, hsla(palette.gold, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, bloomR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    rafId = requestAnimationFrame(render);
  };

  rafId = requestAnimationFrame(render);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    ctx.clearRect(0, 0, width, height);
  };
}
