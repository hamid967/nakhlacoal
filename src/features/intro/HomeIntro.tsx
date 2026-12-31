/**
 * Home intro — "From ember to palm" (من الجمرة إلى النخلة), 4 seconds.
 *
 *   0.0–1.0 s  opaque obsidian screen, breathing ember at center
 *   1.0–2.4 s  golden sparks rise and gather into a palm silhouette (trunk → fronds)
 *   2.4–3.4 s  spark palm dissolves into the official BrandLogo + tagline
 *   3.4–4.0 s  circular clip-path reveal opens from the logo center
 *
 * Mount inside pages/Home.tsx only.
 * Both `css` and `3d` modes from shouldPlayIntro() render this unified scene.
 * QA: `/?intro=css` or `/?intro=3d` forces it; `/?nointro` disables it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { markIntroSeen, shouldPlayIntro, type IntroMode } from './shouldPlayIntro';
import { INTRO_COPY, INTRO_TIMING } from './introSlides';
import { startEmberCanvas } from './emberCanvas';
import { BrandLogo } from '@/components/BrandLogo';
import './intro.css';

type ScenePhase = 'ember' | 'logo' | 'reveal';

function isReducedMotionActive(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (document.documentElement.getAttribute('data-reduce-motion') === '1') return true;
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

/** Move focus to #main-content without flashing a focus ring, then restore normal rings. */
function focusMainSilently(): void {
  const main = document.getElementById('main-content');
  if (!main) return;
  const prevOutline = main.style.outline;
  main.style.outline = 'none';

  const restore = () => {
    main.style.outline = prevOutline;
    main.removeEventListener('blur', restore);
    window.removeEventListener('keydown', onKeyDown, true);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab') restore();
  };

  main.addEventListener('blur', restore);
  window.addEventListener('keydown', onKeyDown, true);
  main.focus({ preventScroll: true });
}

export default function HomeIntro() {
  const [mode, setMode] = useState<IntroMode>(() => shouldPlayIntro());

  const finish = useCallback(() => {
    markIntroSeen();
    setMode('none');
    requestAnimationFrame(focusMainSilently);
  }, []);

  if (mode === 'none') return null;
  return <IntroOverlay onDone={finish} />;
}

function IntroOverlay({ onDone }: { onDone: () => void }) {
  const { i18n } = useTranslation();
  const isAr = !(i18n?.language || 'ar').toLowerCase().startsWith('en');
  const t = isAr ? INTRO_COPY.ar : INTRO_COPY.en;

  const [reduced] = useState<boolean>(() => isReducedMotionActive());
  const [phase, setPhase] = useState<ScenePhase>(reduced ? 'logo' : 'ember');
  const [exiting, setExiting] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const originRef = useRef({ x: 0, y: 0, scale: 160 });
  const doneRef = useRef(false);
  const exitingRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const done = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  const exit = useCallback(() => {
    if (exitingRef.current || doneRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    if (exitTimerRef.current !== null) clearTimeout(exitTimerRef.current);
    const waitMs = reduced ? INTRO_TIMING.reducedFadeMs : INTRO_TIMING.skipExitMs;
    exitTimerRef.current = window.setTimeout(done, waitMs);
  }, [done, reduced]);

  // Measure and cache the circular reveal mask origin at the center of BrandLogo.
  const syncRevealOrigin = useCallback(() => {
    const root = rootRef.current;
    const logo = logoWrapRef.current;
    if (!root || !logo) {
      originRef.current = {
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.46,
        scale: 160,
      };
      return originRef.current;
    }
    const rect = logo.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    root.style.setProperty('--pc-reveal-x', `${Math.round(x)}px`);
    root.style.setProperty('--pc-reveal-y', `${Math.round(y)}px`);
    const scale = Math.max(108, Math.min(rect.width * 0.92, 220));
    originRef.current = { x, y, scale };
    return originRef.current;
  }, []);

  // Scroll lock + initial silent focus on the dialog container (not Skip).
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    syncRevealOrigin();
    rootRef.current?.focus({ preventScroll: true });
    window.addEventListener('resize', syncRevealOrigin, { passive: true });
    return () => {
      window.removeEventListener('resize', syncRevealOrigin);
      html.style.overflow = prevOverflow;
    };
  }, [syncRevealOrigin]);

  // Canvas 2D spark animation (skipped completely in reduced-motion mode).
  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const destroy = startEmberCanvas({
      canvas,
      getOrigin: () => originRef.current,
    });
    return () => {
      destroy();
    };
  }, [reduced]);

  // Master timeline + safety watchdog.
  useEffect(() => {
    const timers: number[] = [];

    if (reduced) {
      timers.push(window.setTimeout(exit, INTRO_TIMING.reducedHoldMs));
      timers.push(
        window.setTimeout(
          done,
          INTRO_TIMING.reducedHoldMs + INTRO_TIMING.reducedFadeMs + INTRO_TIMING.watchdogBufferMs,
        ),
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          if (!exitingRef.current) setPhase('logo');
        }, INTRO_TIMING.gatherEndMs),
      );
      timers.push(
        window.setTimeout(() => {
          if (exitingRef.current) return;
          syncRevealOrigin();
          setPhase('reveal');
        }, INTRO_TIMING.logoEndMs),
      );
      timers.push(
        window.setTimeout(() => {
          if (!exitingRef.current) done();
        }, INTRO_TIMING.totalMs),
      );
      timers.push(
        window.setTimeout(done, INTRO_TIMING.totalMs + INTRO_TIMING.watchdogBufferMs),
      );
    }

    return () => {
      timers.forEach(clearTimeout);
      if (exitTimerRef.current !== null) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [reduced, exit, done, syncRevealOrigin]);

  // Keyboard (Esc skips, Tab trapped inside dialog) + finish on hidden tab.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        exit();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = rootRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!focusables?.length) return;
        const list = Array.from(focusables);
        const idx = list.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        const nextIdx =
          idx === -1
            ? e.shiftKey
              ? list.length - 1
              : 0
            : (idx + (e.shiftKey ? -1 : 1) + list.length) % list.length;
        list[nextIdx].focus();
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') done();
    };

    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [exit, done]);

  return (
    <div
      ref={rootRef}
      className="pc-intro"
      role="dialog"
      aria-modal="true"
      aria-label={t.dialog}
      tabIndex={-1}
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : 'en'}
      data-phase={phase}
      data-exiting={exiting ? 'true' : 'false'}
      data-reduced={reduced ? 'true' : 'false'}
      onClick={exit}
    >
      <div className="pc-intro__bg" aria-hidden="true" />

      {!reduced && (
        <canvas ref={canvasRef} className="pc-intro__canvas" aria-hidden="true" />
      )}

      <button
        type="button"
        className="pc-intro__skip"
        onClick={(e) => {
          e.stopPropagation();
          exit();
        }}
      >
        {t.skip}
      </button>

      <div className="pc-intro__stage">
        <div ref={logoWrapRef} className="pc-intro__logo-wrap">
          <BrandLogo
            eager
            variant="badge"
            width={216}
            height={216}
            alt=""
            className="pc-intro__logo"
          />
        </div>
        <p className="pc-intro__tagline">{t.tagline}</p>
      </div>
    </div>
  );
}
