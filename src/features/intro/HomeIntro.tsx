/**
 * Home intro — a 10-second company introduction, skippable at any time.
 *
 *   0.0–2.4 s  the registered Palm Charcoal logo
 *   2.4–5.2 s  who we are (Charcoal Souq, Al-Balad, Jeddah · products · CR)
 *   5.2–8.2 s  the five registered trademarks
 *   8.2–10  s  tagline + "Enter site"
 *
 * Skip: the Skip button, the "Enter site" button, Esc or Enter. A stray click
 * or scroll no longer ends it. A watchdog removes the overlay even if timers
 * are throttled. Pure CSS/React — no WebGL, so it runs the same everywhere.
 *
 * Mount inside pages/Home.tsx only. QA: `/?intro=css` forces it, `/?nointro` disables it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { markIntroSeen, shouldPlayIntro, type IntroMode } from './shouldPlayIntro';
import { INTRO_COPY, INTRO_SLIDES, INTRO_TOTAL_MS } from './introSlides';
import { trademarks } from '@/data/trademarks';
import { BrandLogo } from '@/components/BrandLogo';
import './intro.css';

const EXIT_MS = 520;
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
  return <IntroOverlay onDone={finish} />;
}

function IntroOverlay({ onDone }: { onDone: () => void }) {
  const { i18n } = useTranslation();
  const isAr = !(i18n?.language || 'ar').toLowerCase().startsWith('en');
  const t = isAr ? INTRO_COPY.ar : INTRO_COPY.en;

  const [slide, setSlide] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(INTRO_TOTAL_MS / 1000));
  const rootRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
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
    setExiting(true);
    window.setTimeout(done, EXIT_MS);
  }, [done]);

  // Scroll lock + initial focus on Skip.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    skipRef.current?.focus({ preventScroll: true });
    return () => { html.style.overflow = prev; };
  }, []);

  // Timeline: advance slides, then exit. One timer chain from a fixed start.
  useEffect(() => {
    const start = performance.now();
    const ids: number[] = [];
    let at = 0;
    INTRO_SLIDES.forEach((s, i) => {
      if (i > 0) ids.push(window.setTimeout(() => setSlide(i), at));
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
        const focusables = rootRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!focusables?.length) return;
        const list = Array.from(focusables);
        const i = list.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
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
      role="dialog"
      aria-modal="true"
      aria-label={t.dialog}
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : 'en'}
      data-exiting={exiting ? 'true' : 'false'}
    >
      <div className="pc-intro__bg" aria-hidden="true" />

      <header className="pc-intro__bar">
        <ol className="pc-intro__progress" aria-hidden="true">
          {INTRO_SLIDES.map((s, i) => (
            <li
              key={s.id}
              data-state={i < slide ? 'done' : i === slide ? 'active' : 'todo'}
              style={{ ['--pc-seg-ms' as string]: `${s.ms}ms` }}
            >
              <i />
            </li>
          ))}
        </ol>
        <button ref={skipRef} type="button" className="pc-intro__skip" onClick={exit}>
          {t.skip}
          <span className="pc-intro__count" aria-hidden="true">{secondsLeft}</span>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" className="pc-intro__skip-icon">
            <path d="M4 3l5 5-5 5M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </header>

      {/* Live region announces each slide's heading for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {[t.company, t.aboutTitle, t.marksTitle, t.tagline][slide]}
      </p>

      <div className="pc-intro__stage">
        {/* 1 — logo */}
        <section className="pc-slide pc-slide--logo" data-active={active(0)} aria-hidden={slide !== 0}>
          <div className="pc-logo">
            <span className="pc-logo__ring" />
            <BrandLogo eager alt="" width={320} height={320} className="pc-logo__img" />
          </div>
          <p className="pc-slide__eyebrow pc-in" style={{ ['--d' as string]: '700ms' }}>{t.company}</p>
          <p className="pc-slide__lead pc-in" style={{ ['--d' as string]: '950ms' }}>{t.logoLine}</p>
        </section>

        {/* 2 — about */}
        <section className="pc-slide pc-slide--about" data-active={active(1)} aria-hidden={slide !== 1}>
          <BrandLogo alt="" width={72} height={72} className="pc-about__mark pc-in" />
          <h2 className="pc-slide__title pc-in" style={{ ['--d' as string]: '120ms' }}>{t.aboutTitle}</h2>
          <p className="pc-slide__text pc-in" style={{ ['--d' as string]: '300ms' }}>{t.about}</p>
          <ul className="pc-facts">
            {t.facts.map((f, i) => (
              <li key={f} className="pc-in" style={{ ['--d' as string]: `${600 + i * 160}ms` }}>{f}</li>
            ))}
          </ul>
        </section>

        {/* 3 — trademarks */}
        <section className="pc-slide pc-slide--marks" data-active={active(2)} aria-hidden={slide !== 2}>
          <h2 className="pc-slide__title pc-in">{t.marksTitle}</h2>
          <p className="pc-slide__lead pc-in" style={{ ['--d' as string]: '150ms' }}>{t.marksSub}</p>
          <ul className="pc-marks">
            {trademarks.map((m, i) => (
              <li key={m.id} className="pc-mark pc-in" style={{ ['--d' as string]: `${350 + i * 180}ms` }}>
                <img src={m.image} alt="" width={160} height={160} loading="eager" decoding="async" />
                <span className="pc-mark__ar">{m.nameAr}</span>
                <span className="pc-mark__en" dir="ltr">{m.nameEn}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 4 — closing */}
        <section className="pc-slide pc-slide--closing" data-active={active(3)} aria-hidden={slide !== 3}>
          <BrandLogo alt="" width={150} height={150} className="pc-closing__logo pc-in" />
          <p className="pc-closing__tagline pc-in" style={{ ['--d' as string]: '200ms' }}>{t.tagline}</p>
          <span className="pc-closing__rule pc-in" style={{ ['--d' as string]: '350ms' }} />
          <button type="button" className="pc-closing__cta pc-in" style={{ ['--d' as string]: '450ms' }} onClick={exit} tabIndex={slide === 3 ? 0 : -1}>
            {t.enter}
          </button>
        </section>
      </div>
    </div>
  );
}
