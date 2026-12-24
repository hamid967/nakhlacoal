/**
 * Home intro — one continuous 10-second scene, skippable at any time.
 *
 *   0.0–3.2 s  a spark crosses a charcoal disc; the registered logo appears in its dish
 *   3.2–6.0 s  the disc sinks to an ember horizon; the product in a majlis
 *   6.0–8.4 s  the five registered trademarks
 *   8.4–10  s  the disc returns behind the tagline, then opens as an iris onto the site
 *
 * Skip: the Skip button, "Enter site" or Esc. A watchdog removes the overlay even
 * if timers are throttled. Mode 'css' (reduced motion, data saver, no WebGL) shows
 * the same content over a still disc.
 *
 * Mount inside pages/Home.tsx only. QA: `/?intro=3d` or `/?intro=css` forces it,
 * `/?nointro` disables it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { markIntroSeen, shouldPlayIntro, type IntroMode } from './shouldPlayIntro';
import { INTRO_COPY, INTRO_SLIDES, INTRO_TOTAL_MS } from './introSlides';
import { trademarks } from '@/data/trademarks';
import { BrandLogo } from '@/components/BrandLogo';
import { startEmber, type EmberPose } from './emberShader';
import './intro.css';
import { tx } from '@/i18n/tx';

const EXIT_MS = 900;
const PHOTO = '/images/products/al-nakhla/al-nakhla-03-lifestyle';
const WATCHDOG_MS = INTRO_TOTAL_MS + EXIT_MS + 1500;

export default function HomeIntro() {
  // Decided before first paint, so repeat visitors never see a flash.
  const [mode, setMode] = useState<IntroMode>(() => shouldPlayIntro());
  const finish = useCallback(() => {
    markIntroSeen();
    setMode('none');
    requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
  }, []);
  if (mode === 'none') return null;
  return <IntroOverlay mode={mode} onDone={finish} />;
}

function IntroOverlay({ mode, onDone }: { mode: IntroMode; onDone: () => void }) {
  const { i18n } = useTranslation();
  const isAr = (i18n?.language || 'ar').toLowerCase().startsWith('ar');
  const t = isAr ? INTRO_COPY.ar : tx(INTRO_COPY.en);

  const [slide, setSlide] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(INTRO_TOTAL_MS / 1000));
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
  const [live, setLive] = useState(false);
  const doneRef = useRef(false);
  const exitingRef = useRef(false);

  const done = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  const exit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    // The iris opens from wherever the disc is; freeze the shader so it stays smooth.
    const anchor = (slideRef.current === 0 ? discRef : closingRef).current?.getBoundingClientRect();
    const root = rootRef.current;
    if (root && anchor?.width) {
      root.style.setProperty('--pc-x', `${anchor.left + anchor.width / 2}px`);
      root.style.setProperty('--pc-y', `${anchor.top + anchor.height / 2}px`);
    }
    stopRef.current?.();
    setExiting(true);
    window.setTimeout(done, EXIT_MS);
  }, [done]);

  // Scroll lock. Focus the dialog itself so the first Tab lands on Skip.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    rootRef.current?.focus({ preventScroll: true });
    return () => { html.style.overflow = prev; };
  }, []);

  // The disc: sits behind the logo, sinks to a horizon, then comes back.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (mode !== '3d' || !canvas) return;
    const pose = (): EmberPose => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const at = slideRef.current === 0 ? discRef.current : slideRef.current === 3 ? closingRef.current : null;
      if (at) {
        const r = at.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
      }
      const radius = Math.max(w * 0.95, h * 0.8);
      return { x: w / 2, y: h * 0.93 + radius, r: radius };
    };
    const stop = startEmber(canvas, pose);
    stopRef.current = stop;
    setLive(!!stop);
    return () => stop?.();
  }, [mode]);

  // Timeline: advance slides, then exit. One timer chain from a fixed start.
  useEffect(() => {
    const start = performance.now();
    const ids: number[] = [];
    let at = 0;
    INTRO_SLIDES.forEach((s, i) => {
      if (i > 0) ids.push(window.setTimeout(() => { slideRef.current = i; setSlide(i); }, at));
      at += s.ms;
    });
    ids.push(window.setTimeout(exit, INTRO_TOTAL_MS));
    ids.push(window.setTimeout(done, WATCHDOG_MS));
    const tick = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((INTRO_TOTAL_MS - (performance.now() - start)) / 1000)));
    }, 250);
    return () => { ids.forEach(clearTimeout); clearInterval(tick); };
  }, [exit, done]);

  // Keyboard: Esc / Enter skip; Tab stays inside the dialog. Hidden tab → finish.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); exit(); return; }
      if (e.key === 'Tab') {
        const focusables = rootRef.current?.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])');
        if (!focusables?.length) return;
        const list = Array.from(focusables);
        const i = list.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        const next = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + list.length) % list.length;
        list[next].focus();
      }
    };
    const onVis = () => { if (document.visibilityState === 'hidden') done(); };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [exit, done]);

  const active = (i: number) => (slide === i ? 'true' : 'false');

  return (
    <div
      ref={rootRef}
      className="pc-intro"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t.dialog}
      dir={isAr ? 'rtl' : 'ltr'}
      lang={i18n.language || 'ar'}
      data-exiting={exiting ? 'true' : 'false'}
      data-live={live ? 'true' : 'false'}
      data-slide={slide}
    >
      <canvas ref={canvasRef} className="pc-intro__canvas" aria-hidden="true" />
      <span className="pc-intro__iris" aria-hidden="true" />

      <header className="pc-intro__bar">
        <button type="button" className="pc-intro__skip" onClick={exit}>
          {t.skip}
          <span className="pc-intro__count" aria-hidden="true">{secondsLeft}</span>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" className="pc-intro__skip-icon">
            <path d="M4 3l5 5-5 5M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </header>
      <span className="pc-intro__time" aria-hidden="true" style={{ ['--pc-total' as string]: `${INTRO_TOTAL_MS}ms` }} />

      {/* Live region announces each slide's heading for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {[t.company, t.aboutTitle, t.marksTitle, t.tagline][slide]}
      </p>

      <div className="pc-intro__stage">
        {/* 1 — ignition, then the logo in the dish of the disc */}
        <section className="pc-slide pc-slide--logo" data-active={active(0)} aria-hidden={slide !== 0}>
          <div ref={discRef} className="pc-disc">
            <span className="pc-disc__logo">
              <BrandLogo eager alt="" width={320} height={320} />
            </span>
          </div>
          <p className="pc-slide__title pc-in" style={{ ['--d' as string]: '1500ms' }}>{t.company}</p>
          <p className="pc-slide__lead pc-in" style={{ ['--d' as string]: '1700ms' }}>{t.logoLine}</p>
        </section>

        {/* 2 — the product where it is used */}
        <section className="pc-slide pc-slide--about" data-active={active(1)} aria-hidden={slide !== 1}>
          <picture className="pc-photo">
            <source type="image/avif" srcSet={`${PHOTO}-480.avif 480w, ${PHOTO}-800.avif 800w, ${PHOTO}-1024.avif 1024w`} sizes="(min-width: 900px) 460px, 70vw" />
            <img src={`${PHOTO}-800.webp`} alt="" width={1024} height={1024} decoding="async" />
          </picture>
          <div className="pc-about">
            <h2 className="pc-slide__title pc-in" style={{ ['--d' as string]: '200ms' }}>{t.aboutTitle}</h2>
            <p className="pc-slide__text pc-in" style={{ ['--d' as string]: '320ms' }}>{t.about}</p>
            <ul className="pc-facts pc-in" style={{ ['--d' as string]: '440ms' }}>
              {t.facts.map((f) => <li key={f}>{f}</li>)}
            </ul>
          </div>
        </section>

        {/* 3 — trademarks */}
        <section className="pc-slide pc-slide--marks" data-active={active(2)} aria-hidden={slide !== 2}>
          <h2 className="pc-slide__title pc-in">{t.marksTitle}</h2>
          <p className="pc-slide__lead pc-in" style={{ ['--d' as string]: '150ms' }}>{t.marksSub}</p>
          <ul className="pc-marks">
            {trademarks.map((m, i) => (
              <li key={m.id} className="pc-mark pc-in" style={{ ['--d' as string]: `${200 + i * 90}ms` }}>
                <img src={m.image} alt="" width={160} height={160} loading="eager" decoding="async" />
                <span className="pc-mark__ar">{m.nameAr}</span>
                <span className="pc-mark__en" dir="ltr">{m.nameEn}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 4 — closing */}
        <section className="pc-slide pc-slide--closing" data-active={active(3)} aria-hidden={slide !== 3}>
          <div ref={closingRef} className="pc-disc pc-disc--closing" />
          <p className="pc-closing__tagline pc-in" style={{ ['--d' as string]: '150ms' }}>{t.tagline}</p>
          <button type="button" className="pc-closing__cta pc-in" style={{ ['--d' as string]: '300ms' }} onClick={exit} tabIndex={slide === 3 ? 0 : -1}>
            {t.enter}
          </button>
        </section>
      </div>
    </div>
  );
}
