import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  BETA_FILM_CHAPTERS,
  BETA_FILM_DURATION_SEC,
  formatPlateNumber,
  formatTimeMMSS,
  getActiveChapter,
  getChapterProgress,
} from './betaConfig';

interface BetaFilmPlayerProps {
  images: string[];
  isAr: boolean;
  isDark?: boolean;
}

interface EmberMote {
  x: number;
  y: number;
  speedY: number;
  driftX: number;
  size: number;
  phase: number;
  alpha: number;
}

function createEmbers(count: number): EmberMote[] {
  const out: EmberMote[] = [];
  for (let i = 0; i < count; i++) {
    const f = (i * 0.61803398875) % 1;
    out.push({
      x: f,
      y: (i * 0.37) % 1,
      speedY: 0.022 + ((i * 19) % 10) * 0.0036,
      driftX: 0.01 + ((i * 11) % 7) * 0.0025,
      size: 1.2 + ((i * 7) % 5) * 0.45,
      phase: i * 1.17,
      alpha: 0.2 + ((i * 13) % 10) * 0.048,
    });
  }
  return out;
}

/** Draws an image covering the target rect with smooth Ken Burns zoom/pan. */
function drawCoverKenBurns(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  scale: number,
  panX: number,
  panY: number,
  opacity: number,
) {
  if (!img.naturalWidth || !img.naturalHeight || opacity <= 0.004) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * scale;
    drawH = drawW / imgRatio;
  }
  const dx = (w - drawW) / 2 + panX * w;
  const dy = (h - drawH) / 2 + panY * h;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

/**
 * BetaFilmPlayer — Museum Screening Room Edition
 * 60fps Canvas 2D brand film with Ken Burns motion, ambient golden ember drift,
 * live-filling segmented chapter rails, and keyboard shortcuts.
 */
export function BetaFilmPlayer({ images, isAr, isDark = true }: BetaFilmPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImgsRef = useRef<HTMLImageElement[]>([]);
  const embersRef = useRef<EmberMote[]>(createEmbers(34));

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  const [playing, setPlaying] = useState<boolean>(!reducedMotion);
  const [timeSec, setTimeSec] = useState<number>(0);
  const [readyCount, setReadyCount] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [redrawTick, setRedrawTick] = useState<number>(0);

  const timeRef = useRef<number>(0);
  const playingRef = useRef<boolean>(playing);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  // Preload film stills so crossfades render seamlessly without blank flashes
  useEffect(() => {
    let cancelled = false;
    const imgs = images.map((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) setReadyCount((c) => c + 1);
      };
      img.src = src;
      return img;
    });
    loadedImgsRef.current = imgs;
    return () => {
      cancelled = true;
    };
  }, [images]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Main render loop — pauses automatically when scrolled out of viewport
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastUiSync = 0;
    let isVisible = true;
    let lastW = 0;
    let lastH = 0;
    let cachedVig: CanvasGradient | null = null;
    let cachedScrim: CanvasGradient | null = null;
    let drawnStatic = false;

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          drawnStatic = false;
          lastTs = performance.now();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const renderFrame = (now: number) => {
      const dt = Math.min(0.08, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (!isVisible || (!playingRef.current && drawnStatic)) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      if (playingRef.current) {
        timeRef.current = (timeRef.current + dt) % BETA_FILM_DURATION_SEC;
        if (now - lastUiSync > 120) {
          lastUiSync = now;
          setTimeSec(timeRef.current);
        }
      }

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH || targetW !== lastW || targetH !== lastH) {
        canvas.width = targetW;
        canvas.height = targetH;
        lastW = targetW;
        lastH = targetH;
        cachedVig = ctx.createRadialGradient(
          targetW * 0.5,
          targetH * 0.44,
          targetW * 0.14,
          targetW * 0.5,
          targetH * 0.5,
          targetW * 0.7,
        );
        cachedVig.addColorStop(0, 'rgba(9, 18, 14, 0.02)');
        cachedVig.addColorStop(1, 'rgba(9, 18, 14, 0.68)');

        cachedScrim = ctx.createLinearGradient(0, targetH * 0.42, 0, targetH);
        cachedScrim.addColorStop(0, 'rgba(9, 18, 14, 0)');
        cachedScrim.addColorStop(0.58, 'rgba(9, 18, 14, 0.48)');
        cachedScrim.addColorStop(1, 'rgba(9, 18, 14, 0.90)');
      }

      ctx.fillStyle = '#09120e';
      ctx.fillRect(0, 0, targetW, targetH);

      const { chapter, index, localProgress } = getActiveChapter(timeRef.current);
      const ease = localProgress * localProgress * (3 - 2 * localProgress);
      const imgs = loadedImgsRef.current;
      const curImg = imgs[chapter.imageIndex];

      // Smooth crossfade from previous chapter during the first 1.25 seconds
      const fadeDuration = 1.25 / chapter.durationSec;
      const prevIdx = (index - 1 + BETA_FILM_CHAPTERS.length) % BETA_FILM_CHAPTERS.length;
      const prevCh = BETA_FILM_CHAPTERS[prevIdx];
      const prevImg = imgs[prevCh.imageIndex];

      if (curImg && curImg.complete) {
        if (localProgress < fadeDuration && prevImg && prevImg.complete) {
          const blend = localProgress / fadeDuration;
          drawCoverKenBurns(ctx, prevImg, targetW, targetH, prevCh.toScale, prevCh.toX, prevCh.toY, 1);
          drawCoverKenBurns(
            ctx,
            curImg,
            targetW,
            targetH,
            chapter.fromScale + (chapter.toScale - chapter.fromScale) * ease,
            chapter.fromX + (chapter.toX - chapter.fromX) * ease,
            chapter.fromY + (chapter.toY - chapter.fromY) * ease,
            blend,
          );
        } else {
          drawCoverKenBurns(
            ctx,
            curImg,
            targetW,
            targetH,
            chapter.fromScale + (chapter.toScale - chapter.fromScale) * ease,
            chapter.fromX + (chapter.toX - chapter.fromX) * ease,
            chapter.fromY + (chapter.toY - chapter.fromY) * ease,
            1,
          );
        }
      }

      if (cachedVig) {
        ctx.fillStyle = cachedVig;
        ctx.fillRect(0, 0, targetW, targetH);
      }
      if (cachedScrim) {
        ctx.fillStyle = cachedScrim;
        ctx.fillRect(0, 0, targetW, targetH);
      }

      // Subtle rising golden ember motes
      if (!reducedMotion && playingRef.current) {
        const t = now * 0.001;
        for (const m of embersRef.current) {
          const yNorm = 1 - ((m.y + t * m.speedY) % 1);
          const xNorm = m.x + Math.sin(t * 0.85 + m.phase) * m.driftX;
          const fade = Math.sin(yNorm * Math.PI);
          ctx.beginPath();
          ctx.fillStyle = `rgba(230, 196, 122, ${(m.alpha * fade).toFixed(3)})`;
          ctx.arc(xNorm * targetW, yNorm * targetH, m.size * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!playingRef.current) drawnStatic = true;
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [readyCount, reducedMotion, playing, redrawTick]);

  const togglePlay = useCallback(() => {
    setPlaying((p) => !p);
  }, []);

  const handleRestart = useCallback(() => {
    timeRef.current = 0;
    setTimeSec(0);
    setPlaying(true);
    setRedrawTick((t) => t + 1);
  }, []);

  const handleScrub = useCallback((nextSec: number) => {
    const safe = Math.max(0, Math.min(BETA_FILM_DURATION_SEC - 0.01, nextSec));
    timeRef.current = safe;
    setTimeSec(safe);
    setRedrawTick((t) => t + 1);
  }, []);

  const handleChapterJump = useCallback((startSec: number) => {
    timeRef.current = startSec;
    setTimeSec(startSec);
    setPlaying(true);
    setRedrawTick((t) => t + 1);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      /* fullscreen not permitted */
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        void toggleFullscreen();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const dir = e.key === 'ArrowRight' ? (isAr ? -1 : 1) : isAr ? 1 : -1;
        const { index } = getActiveChapter(timeRef.current);
        const nextIdx = (index + dir + BETA_FILM_CHAPTERS.length) % BETA_FILM_CHAPTERS.length;
        handleChapterJump(BETA_FILM_CHAPTERS[nextIdx].startSec);
      }
    },
    [handleChapterJump, isAr, toggleFullscreen, togglePlay],
  );

  const active = getActiveChapter(timeSec);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`relative overflow-hidden border focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${
        isDark ? 'border-gold/25 bg-obsidian-2' : 'border-gold/35 bg-card shadow-card'
      }`}
    >
      {/* Architectural corner hairline ticks */}
      <span className="pointer-events-none absolute start-3 top-3 z-10 h-4 w-4 border-s border-t border-gold/55" aria-hidden="true" />
      <span className="pointer-events-none absolute end-3 top-3 z-10 h-4 w-4 border-e border-t border-gold/55" aria-hidden="true" />

      {/* Cinema widescreen viewport */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-obsidian">
        <canvas
          ref={canvasRef}
          onClick={togglePlay}
          className="h-full w-full cursor-pointer object-cover"
          data-testid="beta-film-canvas"
          aria-label={
            isAr
              ? 'مقطع فيديو تعريفي عن فحم النخلة وتراث جدة البلد'
              : 'Brand film showcase for Palm Charcoal and Jeddah Al-Balad heritage'
          }
        />

        {/* Quiet top-edge curatorial chapter counter */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-6 pt-5 text-[11px] font-medium text-obsidian-foreground/85 sm:px-8 sm:pt-6">
          <span className="tabular-nums" dir="ltr">
            {isAr ? `الفصل ${formatPlateNumber(active.index)} / IV` : `Chapter ${formatPlateNumber(active.index)} / IV`}
          </span>
          <span className="font-mono tabular-nums text-gold-hi/90" dir="ltr">
            {formatTimeMMSS(timeSec)} — {formatTimeMMSS(BETA_FILM_DURATION_SEC)}
          </span>
        </div>

        {/* Lower cinematic caption overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1.5 px-6 pb-6 sm:px-10 sm:pb-9">
          <span className="text-xs font-medium text-gold-hi">
            {isAr ? active.chapter.titleAr : active.chapter.titleEn}
          </span>
          <p className="max-w-2xl font-display text-xl font-bold leading-snug text-obsidian-foreground sm:text-3xl">
            {isAr ? active.chapter.subtitleAr : active.chapter.subtitleEn}
          </p>
        </div>

        {/* Sculptural play medallion shown only when paused */}
        {!playing && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isAr ? 'تشغيل الفيلم التعريفي' : 'Play brand film'}
            className="absolute inset-0 m-auto flex h-20 w-20 items-center justify-center rounded-full border border-gold/75 bg-obsidian/75 text-gold-hi transition-transform duration-200 hover:scale-105 hover:bg-obsidian/90"
          >
            <Play className="h-7 w-7 translate-x-[1px]" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Live segmented chapter progress rails */}
      <div
        className={`grid grid-cols-2 gap-px sm:grid-cols-4 ${isDark ? 'bg-gold/15' : 'bg-gold/25'}`}
        role="tablist"
        aria-label={isAr ? 'فصول الفيلم' : 'Film chapters'}
      >
        {BETA_FILM_CHAPTERS.map((ch, idx) => {
          const isCurrent = active.index === idx;
          const progress = getChapterProgress(idx, timeSec);
          return (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => handleChapterJump(ch.startSec)}
              className={`group relative flex flex-col gap-2.5 px-4 py-3.5 text-start transition-colors sm:px-5 sm:py-4 ${
                isDark
                  ? isCurrent
                    ? 'bg-obsidian-2 text-obsidian-foreground'
                    : 'bg-obsidian text-obsidian-muted hover:bg-obsidian-2/60 hover:text-obsidian-foreground'
                  : isCurrent
                    ? 'bg-muted/80 text-foreground'
                    : 'bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`font-medium whitespace-nowrap truncate ${isCurrent ? (isDark ? 'text-gold-hi' : 'text-gold-ink') : ''}`}>
                  {isAr ? ch.titleAr : ch.titleEn}
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-65" dir="ltr">
                  {formatPlateNumber(idx)}
                </span>
              </div>
              <span className={`relative h-[2px] w-full overflow-hidden ${isDark ? 'bg-gold/15' : 'bg-gold/25'}`} aria-hidden="true">
                <span
                  className={`absolute inset-y-0 start-0 transition-[width] duration-150 ease-linear ${isDark ? 'bg-gold-hi' : 'bg-gold'}`}
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Quiet minimalist screening transport bar */}
      <div
        className={`flex items-center gap-3 border-t px-4 py-3 sm:px-6 ${
          isDark ? 'border-gold/15 bg-obsidian' : 'border-gold/25 bg-card'
        }`}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
            isDark
              ? 'border-gold/30 text-gold-hi hover:border-gold hover:bg-obsidian-2'
              : 'border-gold/45 text-gold-ink hover:border-gold hover:bg-muted'
          }`}
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={handleRestart}
          aria-label={isAr ? 'إعادة التشغيل' : 'Restart film'}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
            isDark
              ? 'border-gold/15 text-obsidian-muted hover:border-gold/45 hover:text-obsidian-foreground'
              : 'border-border text-muted-foreground hover:border-gold/60 hover:text-foreground'
          }`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex flex-1 items-center gap-3 px-1">
          <label htmlFor="beta-film-scrubber" className="sr-only">
            {isAr ? 'شريط التقدم' : 'Film timeline'}
          </label>
          <input
            id="beta-film-scrubber"
            type="range"
            min={0}
            max={BETA_FILM_DURATION_SEC}
            step={0.1}
            value={timeSec}
            onChange={(e) => handleScrub(Number(e.target.value))}
            className="h-1 w-full cursor-pointer accent-gold"
          />
          <span className={`hidden shrink-0 text-[11px] md:inline whitespace-nowrap ${isDark ? 'text-obsidian-dim' : 'text-muted-foreground'}`}>
            {isAr ? 'مسافة للتشغيل · الأسهم للفصول' : 'Space to play · Arrows for chapters'}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? (isAr ? 'إنهاء ملء الشاشة' : 'Exit fullscreen') : isAr ? 'ملء الشاشة' : 'Fullscreen'}
          className={`hidden h-10 w-10 shrink-0 items-center justify-center border transition-colors sm:inline-flex ${
            isDark
              ? 'border-gold/15 text-obsidian-muted hover:border-gold/45 hover:text-obsidian-foreground'
              : 'border-border text-muted-foreground hover:border-gold/60 hover:text-foreground'
          }`}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
