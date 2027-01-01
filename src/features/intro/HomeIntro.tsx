/**
 * Home intro. Two versions share one overlay, one skip path and one ending:
 *
 *   cinematic (15 s)  real-time 3D film: a charcoal cube ignites, cracks open,
 *                     and the logo's own palm grows out of it in gold, then
 *                     turns into the official logo. Lazy-loaded (three.js).
 *   light (4 s)       2D sparks. Used for weak devices, slow networks, missing
 *                     WebGL, or when the 3D chunk fails or takes too long.
 *
 * Reduced motion gets a still logo. The clock starts when the film is ready.
 * Mount inside pages/Home.tsx only.
 * QA: `/?intro=3d` or `/?intro=css` forces a version; `/?nointro` disables it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { markIntroSeen, shouldPlayIntro, type IntroMode } from './shouldPlayIntro';
import { INTRO_COPY, INTRO_TIMING } from './introSlides';
import { startEmberCanvas } from './emberCanvas';
import { CINEMATIC } from './cinematicTimeline';
import type { IntroScene } from './IntroScene3D';
import { startIntroSound, type IntroSound } from './introSound';
import { Volume2, VolumeX } from 'lucide-react';
import logoUrl from '@/assets/trademarks/trademark-0.webp';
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
  return <IntroOverlay onDone={finish} allow3d={mode === '3d'} />;
}

function IntroOverlay({ onDone, allow3d }: { onDone: () => void; allow3d: boolean }) {
  const { i18n } = useTranslation();
  const isAr = !(i18n?.language || 'ar').toLowerCase().startsWith('en');
  const t = isAr ? INTRO_COPY.ar : INTRO_COPY.en;

  const [reduced] = useState<boolean>(() => isReducedMotionActive());
  const [cinematic, setCinematic] = useState(allow3d && !reduced);
  // The film's clock only starts once its scene is ready to draw.
  const [ready, setReady] = useState(!cinematic);
  const [soundOn, setSoundOn] = useState(false);
  const [phase, setPhase] = useState<ScenePhase>(reduced ? 'logo' : 'ember');
  const [exiting, setExiting] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const originRef = useRef({ x: 0, y: 0, scale: 160 });
  const startedAtRef = useRef(0);
  const soundRef = useRef<IntroSound | null>(null);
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

  // 3D film. Any failure or delay falls back to the light version.
  useEffect(() => {
    if (!cinematic) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let scene: IntroScene | null = null;
    let raf = 0;
    const fallBack = () => {
      if (cancelled || exitingRef.current) return;
      if (startedAtRef.current) done();
      else setCinematic(false);
    };
    const timeout = window.setTimeout(fallBack, CINEMATIC.loadTimeoutMs);
    const onResize = () => scene?.resize();

    import('./IntroScene3D')
      .then(({ createIntroScene }) =>
        cancelled
          ? null
          : createIntroScene({
              canvas,
              logoUrl,
              getLogoRect: () => {
                // offset* ignores the CSS entrance transform, unlike getBoundingClientRect.
                const el = logoWrapRef.current;
                if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2, width: 300 };
                return {
                  x: el.offsetLeft + el.offsetWidth / 2,
                  y: el.offsetTop + el.offsetHeight / 2,
                  width: el.offsetWidth,
                };
              },
              force: new URLSearchParams(window.location.search).get('intro') === '3d',
              onContextLost: fallBack,
            }),
      )
      .then((created) => {
        if (!created) return;
        if (cancelled) {
          created.dispose();
          return;
        }
        clearTimeout(timeout);
        scene = created;
        window.addEventListener('resize', onResize, { passive: true });
        startedAtRef.current = performance.now();
        setReady(true);
        const loop = () => {
          const ms = performance.now() - startedAtRef.current;
          // The page's own logo covers the canvas from here on; stop drawing behind it.
          if (exitingRef.current) return;
          if (ms < CINEMATIC.revealMs) raf = requestAnimationFrame(loop);
          created.render(ms);
        };
        loop();
      })
      .catch(fallBack);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      scene?.dispose();
    };
  }, [cinematic, done]);

  const toggleSound = () => {
    if (soundRef.current) soundRef.current.setOn(!soundOn);
    else soundRef.current = startIntroSound(performance.now() - startedAtRef.current);
    setSoundOn(!soundOn);
  };
  useEffect(() => () => soundRef.current?.stop(), []);

  // Canvas 2D spark animation (light version only).
  useEffect(() => {
    if (reduced || cinematic) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const destroy = startEmberCanvas({
      canvas,
      getOrigin: () => originRef.current,
    });
    return () => {
      destroy();
    };
  }, [reduced, cinematic]);

  // Master timeline + safety watchdog.
  useEffect(() => {
    const timers: number[] = [];
    if (!ready && cinematic) return;
    const timing = cinematic
      ? { logo: CINEMATIC.logoMs, reveal: CINEMATIC.revealMs, total: CINEMATIC.totalMs }
      : { logo: INTRO_TIMING.gatherEndMs, reveal: INTRO_TIMING.logoEndMs, total: INTRO_TIMING.totalMs };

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
        }, timing.logo),
      );
      timers.push(
        window.setTimeout(() => {
          if (exitingRef.current) return;
          syncRevealOrigin();
          setPhase('reveal');
        }, timing.reveal),
      );
      timers.push(
        window.setTimeout(() => {
          if (!exitingRef.current) done();
        }, timing.total),
      );
      timers.push(
        window.setTimeout(done, timing.total + INTRO_TIMING.watchdogBufferMs),
      );
    }

    return () => {
      timers.forEach(clearTimeout);
      if (exitTimerRef.current !== null) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [reduced, cinematic, ready, exit, done, syncRevealOrigin]);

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
      data-cinematic={cinematic ? 'true' : 'false'}
      data-ready={ready ? 'true' : 'false'}
      data-reduced={reduced ? 'true' : 'false'}
      onClick={exit}
    >
      <div className="pc-intro__bg" aria-hidden="true" />

      {!reduced && (
        // A canvas keeps its first context type, so each version needs its own element.
        <canvas key={cinematic ? '3d' : '2d'} ref={canvasRef} className="pc-intro__canvas" aria-hidden="true" />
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

      {cinematic && ready && (
        <button
          type="button"
          className="pc-intro__sound"
          aria-label={soundOn ? t.soundOff : t.soundOn}
          aria-pressed={soundOn}
          onClick={(e) => {
            e.stopPropagation();
            toggleSound();
          }}
        >
          {soundOn ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
        </button>
      )}

      {cinematic && <div className="pc-intro__glow" aria-hidden="true" />}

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
