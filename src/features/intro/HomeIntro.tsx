/**
 * Home intro overlay — "Majlis Noir" cinematic opening (design.md §3, engineering.md §6).
 *
 * Mount inside pages/Home.tsx only. Eager and small: it decides the mode
 * synchronously (no flash on repeat visits), paints a CSS curtain at once, and
 * only pulls in three.js (IntroScene3D chunk) when the gate says '3d'.
 *
 * Timeline (ms from mount): 3D 0–3700 play → 3700–4220 iris exit;
 * CSS fallback ≈1.65 s; reduced motion 900 ms + 200 ms fade. A single
 * watchdog removes the overlay at 5000 ms whatever happens.
 *
 * QA: `/?intro=3d` or `/?intro=css` forces a mode, `/?nointro` disables it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { markIntroSeen, shouldPlayIntro, type IntroMode } from './shouldPlayIntro';
import { introLayout } from './layout';
import { PalmMark } from './PalmMark';
import { IntroFallback } from './IntroFallback';
import { BrandLogo } from '@/components/BrandLogo';
import type { IntroScene3DProps } from './IntroScene3D';
import './intro.css';

type Visual = '3d' | 'css' | 'reduced';
type Phase = 'play' | 'exit';

const READY_DEADLINE_MS = 1200;
const EXIT_AT_3D_MS = 3700;
const EXIT_AFTER_CSS_MS = 1200;
const EXIT_AFTER_REDUCED_MS = 900;
const WATCHDOG_MS = 5000;
const EXIT_DURATION: Record<Visual, number> = { '3d': 520, css: 450, reduced: 200 };
const EXIT_DURATION_SKIP = 380;

const COPY = {
  ar: { skip: 'تخطي المقدمة', tagline: 'من جدة البلد.. إلى العالم' },
  en: { skip: 'Skip intro', tagline: 'From Al-Balad, to the world' },
} as const;

function prefersReduced() {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

export default function HomeIntro() {
  // Lazy init: decided before first paint, so repeat visitors never see a flash.
  const [mode, setMode] = useState<IntroMode>(() => shouldPlayIntro());
  const finish = useCallback(() => {
    markIntroSeen();
    setMode('none');
    requestAnimationFrame(() => {
      const main = document.getElementById('main-content');
      main?.focus({ preventScroll: true });
    });
  }, []);
  if (mode === 'none') return null;
  return <IntroOverlay mode={mode} onDone={finish} />;
}

function IntroOverlay({ mode, onDone }: { mode: Exclude<IntroMode, 'none'>; onDone: () => void }) {
  const { i18n } = useTranslation();
  const isAr = !(i18n?.language || 'ar').toLowerCase().startsWith('en');
  const copy = isAr ? COPY.ar : COPY.en;

  const [startAt] = useState(() => performance.now());
  const [visual, setVisual] = useState<Visual>(() => (mode === '3d' ? '3d' : prefersReduced() ? 'reduced' : 'css'));
  const [phase, setPhase] = useState<Phase>('play');
  const [fast, setFast] = useState(false);
  const [Scene, setScene] = useState<ComponentType<IntroScene3DProps> | null>(null);
  const [ready, setReady] = useState(false);
  const [layout, setLayout] = useState(() => introLayout(window.innerWidth, window.innerHeight));

  const readyRef = useRef(false);
  const visualRef = useRef(visual);
  visualRef.current = visual;
  const phaseRef = useRef<Phase>('play');
  const skipRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(false);

  const done = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  const startExit = useCallback((skipped = false) => {
    if (phaseRef.current !== 'play') return;
    phaseRef.current = 'exit';
    if (skipped) setFast(true);
    setPhase('exit');
  }, []);
  const skip = useCallback(() => startExit(true), [startExit]);

  // Scroll lock on <html> + focus the Skip button; restore on unmount.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    skipRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  // The single hard cap.
  useEffect(() => {
    const id = window.setTimeout(done, WATCHDOG_MS);
    return () => window.clearTimeout(id);
  }, [done]);

  // 3D: fetch the scene chunk immediately; fall back to CSS if not on screen by 1.2 s.
  useEffect(() => {
    if (mode !== '3d') return;
    let alive = true;
    import('./IntroScene3D')
      .then((m) => {
        if (alive && visualRef.current === '3d') setScene(() => m.default);
      })
      .catch(() => {
        if (alive && visualRef.current === '3d') setVisual('css');
      });
    const id = window.setTimeout(() => {
      if (!readyRef.current && visualRef.current === '3d') {
        setVisual('css');
        setScene(null);
      }
    }, Math.max(0, READY_DEADLINE_MS - (performance.now() - startAt)));
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [mode, startAt]);

  const onSceneReady = useCallback(() => {
    if (visualRef.current !== '3d' || readyRef.current) return;
    readyRef.current = true;
    setReady(true);
  }, []);

  // Schedule the natural exit for the active visual.
  useEffect(() => {
    if (phase !== 'play') return;
    let delay: number;
    if (visual === '3d') {
      if (!ready) return;
      delay = EXIT_AT_3D_MS - (performance.now() - startAt);
    } else if (visual === 'css') delay = EXIT_AFTER_CSS_MS;
    else delay = EXIT_AFTER_REDUCED_MS;
    const id = window.setTimeout(() => startExit(false), Math.max(0, delay));
    return () => window.clearTimeout(id);
  }, [visual, ready, phase, startAt, startExit]);

  // Exit → unmount (timer rather than animationend, so it also works with animations disabled).
  useEffect(() => {
    if (phase !== 'exit') return;
    const ms = fast && visual !== 'reduced' ? EXIT_DURATION_SKIP : EXIT_DURATION[visual];
    const id = window.setTimeout(done, ms + 30);
    return () => window.clearTimeout(id);
  }, [phase, fast, visual, done]);

  // Skip inputs: keys, wheel, touch-scroll; pause → finish when the tab is hidden.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        skip();
      } else if (e.key === 'Tab') {
        e.preventDefault(); // only one control in the dialog: keep focus on Skip
        skipRef.current?.focus();
      }
    };
    const onScrollish = () => skip();
    const onVis = () => {
      if (document.visibilityState === 'hidden') done();
    };
    const onResize = () => setLayout(introLayout(window.innerWidth, window.innerHeight));
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', onScrollish, { passive: true });
    window.addEventListener('touchmove', onScrollish, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', onScrollish);
      window.removeEventListener('touchmove', onScrollish);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [skip, done]);

  const vars = {
    '--pc-mark-top': `${layout.markTopPct}%`,
    '--pc-mark-h': `${layout.markPctH}vh`,
    '--pc-ring-d': `${layout.ringPctH}vh`,
    '--pc-wm-top': `${layout.wordmarkTopPct}%`,
  } as CSSProperties;

  return (
    <div
      className="pc-intro"
      role="dialog"
      aria-modal="true"
      aria-label="مقدمة فحم النخلة"
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : 'en'}
      data-visual={visual}
      data-phase={phase}
      data-ready={ready ? 'true' : 'false'}
      data-fast={fast ? 'true' : 'false'}
      style={vars}
      onPointerDown={skip}
    >
      <div className="pc-intro__stage">
        {visual === '3d' && (
          <div className="pc-intro__curtain" aria-hidden="true">
            <span className="pc-intro__spark" />
          </div>
        )}
        {visual === '3d' && Scene && (
          <div className="pc-intro__canvas" aria-hidden="true">
            <Scene startAt={startAt} onReady={onSceneReady} />
          </div>
        )}
        {visual === 'css' && <IntroFallback />}
        {visual === 'reduced' && (
          <div className="pc-intro__static" aria-hidden="true">
            <PalmMark className="pc-intro__static-mark" />
          </div>
        )}
        <div className="pc-intro__vignette" aria-hidden="true" />
        <div className="pc-wm" key={visual} aria-hidden="true">
          {/* Payoff is the real registered mark (palm-charcoal-logo.png), not a
              typeset reconstruction — the PNG already bakes in both the Arabic
              and English wordmark, so one image serves both languages. */}
          <span className="pc-wm__logo">
            <BrandLogo eager alt="" className="pc-wm__logo-img" width={168} height={168} />
          </span>
          <span className="pc-wm__rule">
            <i />
          </span>
          <p className="pc-wm__tagline">{copy.tagline}</p>
        </div>
        <div className="pc-intro__progress" key={`p-${visual}`} aria-hidden="true" />
      </div>
      <div className="pc-intro__iris-ring" aria-hidden="true" />
      <button
        ref={skipRef}
        type="button"
        className="pc-intro__skip"
        onClick={skip}
        onPointerDown={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        <span>{copy.skip}</span>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
          <path d="M4 3l5 5-5 5M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
