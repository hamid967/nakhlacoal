import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Box, ChevronLeft, ChevronRight, Globe, Moon, Play, Sun, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { SEO } from '@/components/SEO';
import { trademarks } from '@/data/trademarks';
import { getVerifiedFacts } from '@/data/verifiedFacts';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { patchSiteTemplate, useSiteTemplate } from '@/lib/siteTemplate';
import { BetaFilmPlayer } from './BetaFilmPlayer';
import {
  BETA_GALLERY_ITEMS,
  GALLERY_CATEGORIES,
  type GalleryCategory,
  calculateScrollProgress,
  filterGalleryItems,
  formatPlateNumber,
} from './betaConfig';

import luxuryHeroMonolith from '@/assets/images/luxury_hero_monolith_1798749028181.jpg';
import betaHeroEmber from '@/assets/images/beta_hero_ember_1798748516297.jpg';
import betaJeddahSouq from '@/assets/images/beta_jeddah_souq_1798748517918.jpg';
import craftProcessImg from '@/assets/design/craft-process.jpg';
import journeyKilnImg from '@/assets/journey/03-kiln.jpg';
import luxuryJeddahRawashin from '@/assets/images/luxury_jeddah_rawashin_1798749030095.jpg';
import luxuryArchiveBrass from '@/assets/images/luxury_archive_brass_macro_1798749029686.jpg';
import betaLuxuryPack from '@/assets/images/beta_luxury_pack_1798748516955.jpg';
import betaMajlisIncense from '@/assets/images/beta_majlis_incense_1798748516216.jpg';
import designPackagingImg from '@/assets/design/packaging.jpg';
import designProductHeroImg from '@/assets/design/product-hero.jpg';

/** 11 unique assets: 0 Hero · 1–4 Film chapters · 5–10 Gallery plates (zero duplicates). */
const FILM_IMAGES = [
  luxuryHeroMonolith,
  betaHeroEmber,
  betaJeddahSouq,
  craftProcessImg,
  journeyKilnImg,
  luxuryJeddahRawashin,
  luxuryArchiveBrass,
  betaLuxuryPack,
  betaMajlisIncense,
  designPackagingImg,
  designProductHeroImg,
];

interface BetaGateProps {
  /** Called strictly when the visitor explicitly clicks the "دخول الموقع" button. */
  onEnter: () => void;
}

/**
 * BetaGate — «دار فحم النخلة | نموذج المعاينة الفاخر»
 * Majlis Noir haute monograph preview cover featuring:
 *  - Full-bleed chiaroscuro hero with subtle scroll parallax
 *  - Museum screening room film player with live chapter rails
 *  - Filterable 6-plate exhibition gallery with darkroom lightbox
 *  - Editorial manifesto & live verified specification ledger
 *  - Interactive SAIP-registered trademark heritage vault
 *
 * Strict rule: never opens the site automatically; waits strictly for explicit click.
 */
export default function BetaGate({ onEnter }: BetaGateProps) {
  const { i18n } = useTranslation();
  const isAr = !(i18n?.language || 'ar').toLowerCase().startsWith('en');
  const EnterArrow = isAr ? ArrowLeft : ArrowRight;
  const tpl = useSiteTemplate();
  const isDark = tpl.skin === 'majlis-obsidian';

  const [galleryCategory, setGalleryCategory] = useState<GalleryCategory>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [selectedTmId, setSelectedTmId] = useState<string>(trademarks[0]?.id ?? '');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [heroShift, setHeroShift] = useState<number>(0);

  const facts = useMemo(() => getVerifiedFacts(), []);
  const filteredPlates = useMemo(() => filterGalleryItems(galleryCategory), [galleryCategory]);
  const selectedTm = useMemo(
    () => trademarks.find((t) => t.id === selectedTmId) ?? trademarks[0],
    [selectedTmId],
  );

  const toggleLanguage = useCallback(() => {
    const next = isAr ? 'en' : 'ar';
    i18n?.changeLanguage(next);
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = next;
  }, [i18n, isAr]);

  const toggleTheme = useCallback(() => {
    patchSiteTemplate({ skin: isDark ? 'palm-ivory' : 'majlis-obsidian' });
  }, [isDark]);

  // Semantic theme tokens derived strictly from design tokens (zero hardcoded hex)
  const pageSurface = isDark
    ? 'bg-obsidian text-obsidian-foreground'
    : 'bg-background text-foreground';
  const sectionBase = isDark ? 'bg-obsidian border-gold/15' : 'bg-background border-gold/25';
  const sectionAlt = isDark ? 'bg-obsidian-2/35 border-gold/15' : 'bg-muted/45 border-gold/25';
  const headingInk = isDark ? 'text-obsidian-foreground' : 'text-foreground';
  const bodyInk = isDark ? 'text-obsidian-muted' : 'text-muted-foreground';
  const dimInk = isDark ? 'text-obsidian-dim' : 'text-muted-foreground/85';
  const accentInk = isDark ? 'text-gold-hi' : 'text-gold-ink';
  const cardSurface = isDark ? 'bg-obsidian border-gold/25' : 'bg-card border-gold/30 shadow-card';
  const panelSurface = isDark ? 'bg-obsidian border-gold/20' : 'bg-card border-gold/30';

  // Passive scroll listener for hairline reading progress & gentle hero parallax
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let rafId = 0;

    const update = () => {
      const y = window.scrollY || 0;
      const docH = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      setScrollProgress(calculateScrollProgress(y, docH, vh));
      if (!reduce && y < vh * 1.2) {
        setHeroShift(Math.round(y * 0.14));
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Keyboard navigation for darkroom gallery lightbox
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      else if (e.key === 'ArrowRight') {
        setLightboxIdx((i) =>
          i === null ? null : (i + (isAr ? -1 : 1) + BETA_GALLERY_ITEMS.length) % BETA_GALLERY_ITEMS.length,
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) =>
          i === null ? null : (i + (isAr ? 1 : -1) + BETA_GALLERY_ITEMS.length) % BETA_GALLERY_ITEMS.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, isAr]);

  const scrollTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const activeLightbox = lightboxIdx !== null ? BETA_GALLERY_ITEMS[lightboxIdx] : null;
  const scrolled = scrollProgress > 0.015;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      data-beta-gate="true"
      data-beta-theme={isDark ? 'dark' : 'light'}
      className={`min-h-dvh selection:bg-gold/30 ${pageSurface}`}
    >
      <SEO
        title={
          isAr
            ? 'فحم النخلة | نموذج المعاينة الفاخر — الفيلم، المعرض والعلامات'
            : 'Palm Charcoal | Luxury Preview Edition — Film, Gallery & Marks'
        }
        description={
          isAr
            ? 'الإصدار التجريبي الفاخر لموقع فحم النخلة من جدة البلد: الفيلم التعريفي، معرض الصور المختارة، نبذة عن الدار، وخزانة العلامات التجارية المسجلة لدى SAIP.'
            : 'Luxury preview edition of Palm Charcoal from Jeddah Al-Balad: brand film, curated exhibition gallery, house manifesto, and SAIP-registered trademarks.'
        }
        path="/preview"
      />

      {/* Top reading progress hairline */}
      <div
        className="fixed inset-x-0 top-0 z-50 h-[2px] pointer-events-none bg-transparent"
        aria-hidden="true"
      >
        <div
          className={`h-full transition-[width] duration-100 ease-linear ${isDark ? 'bg-gold-hi' : 'bg-gold'}`}
          style={{ width: `${Math.round(scrollProgress * 1000) / 10}%` }}
        />
      </div>

      {/* 3-Zone Maison Header (compact on mobile, refined 64px on desktop) */}
      <header
        className={`sticky top-0 z-30 border-b transition-colors duration-300 ${
          isDark
            ? scrolled
              ? 'border-gold/25 bg-obsidian/95 backdrop-blur-md'
              : 'border-gold/10 bg-obsidian/75 backdrop-blur-sm'
            : scrolled
              ? 'border-gold/30 bg-background/95 backdrop-blur-md'
              : 'border-gold/20 bg-background/85 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex h-[56px] max-w-[1320px] items-center justify-between gap-4 px-4 sm:h-[64px] sm:px-8 lg:gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex shrink-0 items-center gap-3 whitespace-nowrap"
          >
            <BrandLogo variant="badge" width={34} height={34} className="h-[34px] w-[34px]" eager />
            <span className={`font-display text-lg font-bold whitespace-nowrap shrink-0 ${headingInk}`}>
              {isAr ? 'فحم النخلة' : 'Palm Charcoal'}
            </span>
          </button>

          <nav
            className={`hidden items-center gap-7 text-[13px] font-medium md:flex ${bodyInk}`}
            aria-label={isAr ? 'أقسام المعاينة' : 'Preview sections'}
          >
            <button
              type="button"
              onClick={() => scrollTo('beta-film')}
              className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors ${isDark ? 'hover:text-gold-hi' : 'hover:text-gold-ink'}`}
            >
              {isAr ? 'الفيلم' : 'Film'}
              <span className={`absolute inset-x-0 -bottom-0.5 h-px origin-center scale-x-0 transition-transform duration-200 group-hover:scale-x-100 ${isDark ? 'bg-gold-hi' : 'bg-gold'}`} />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('beta-gallery')}
              className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors ${isDark ? 'hover:text-gold-hi' : 'hover:text-gold-ink'}`}
            >
              {isAr ? 'المعرض' : 'Gallery'}
              <span className={`absolute inset-x-0 -bottom-0.5 h-px origin-center scale-x-0 transition-transform duration-200 group-hover:scale-x-100 ${isDark ? 'bg-gold-hi' : 'bg-gold'}`} />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('beta-about')}
              className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors ${isDark ? 'hover:text-gold-hi' : 'hover:text-gold-ink'}`}
            >
              {isAr ? 'الدار' : 'House'}
              <span className={`absolute inset-x-0 -bottom-0.5 h-px origin-center scale-x-0 transition-transform duration-200 group-hover:scale-x-100 ${isDark ? 'bg-gold-hi' : 'bg-gold'}`} />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('beta-trademarks')}
              className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors ${isDark ? 'hover:text-gold-hi' : 'hover:text-gold-ink'}`}
            >
              {isAr ? 'العلامات' : 'Trademarks'}
              <span className={`absolute inset-x-0 -bottom-0.5 h-px origin-center scale-x-0 transition-transform duration-200 group-hover:scale-x-100 ${isDark ? 'bg-gold-hi' : 'bg-gold'}`} />
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              data-beta-theme-toggle="true"
              aria-label={isDark ? (isAr ? 'التبديل إلى الوضع الفاتح' : 'Switch to light mode') : (isAr ? 'التبديل إلى الوضع الداكن' : 'Switch to dark mode')}
              title={isDark ? (isAr ? 'الوضع الفاتح' : 'Light Mode') : (isAr ? 'الوضع الداكن' : 'Dark Mode')}
              className={`inline-flex h-10 w-10 items-center justify-center border transition-colors ${
                isDark
                  ? 'border-gold/25 text-gold-hi hover:border-gold/60 hover:bg-obsidian-2'
                  : 'border-gold/35 text-gold-ink hover:border-gold hover:bg-muted'
              }`}
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 text-xs font-semibold transition-colors ${bodyInk} hover:${accentInk}`}
              aria-label={isAr ? 'تبديل اللغة إلى الإنجليزية' : 'Switch language to Arabic'}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? 'EN' : 'عربي'}
            </button>
            <button
              type="button"
              onClick={onEnter}
              data-beta-enter-btn="header"
              className="btn-gold min-h-[40px] px-4 py-2 text-xs sm:px-5 sm:text-[13px] whitespace-nowrap shrink-0"
            >
              {isAr ? 'دخول الموقع' : 'Enter Website'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Theatrical Chiaroscuro Hero Stage */}
        <section className="relative flex min-h-[calc(100dvh-56px)] flex-col justify-between overflow-hidden border-b border-gold/20 sm:min-h-[calc(100dvh-64px)]">
          {/* Full-bleed parallax chiaroscuro backdrop (mirrored in RTL so the mabkhara sits on the left) */}
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={luxuryHeroMonolith}
              alt={
                isAr
                  ? 'مبخرة نحاسية مطروقة يدوياً تتوهج بداخلها مكعبات فحم جوز الهند مع خيط دخان عود هادئ'
                  : 'Hand-hammered brass mabkhara with glowing coconut charcoal cubes and delicate oud smoke'
              }
              referrerPolicy="no-referrer"
              style={{
                transform: `translate3d(0, ${heroShift}px, 0) ${isAr ? 'scaleX(-1)' : ''}`,
              }}
              className="h-[112%] w-full object-cover object-center will-change-transform"
            />
            {/* Directional obsidian vignette protecting headline legibility */}
            <div
              className="absolute inset-0"
              style={{
                background: isAr
                  ? 'linear-gradient(270deg, hsl(155 24% 6% / 0.90) 0%, hsl(155 24% 6% / 0.72) 44%, hsl(155 24% 6% / 0.14) 76%, hsl(155 24% 6% / 0.35) 100%)'
                  : 'linear-gradient(90deg, hsl(155 24% 6% / 0.90) 0%, hsl(155 24% 6% / 0.72) 44%, hsl(155 24% 6% / 0.14) 76%, hsl(155 24% 6% / 0.35) 100%)',
              }}
              aria-hidden="true"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, hsl(155 24% 6% / 0.42) 0%, transparent 28%, transparent 72%, hsl(155 24% 6% / 0.94) 100%)',
              }}
              aria-hidden="true"
            />
          </div>

          {/* Subtle architectural top inset spacer */}
          <div className="relative mx-auto flex w-full max-w-[1320px] items-center justify-between px-4 pt-8 text-xs text-gold-hi/90 sm:px-8 sm:pt-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span>{isAr ? 'إصدار المعاينة التجريبي' : 'Private Preview Edition'}</span>
              <span aria-hidden="true" className="text-gold/50">·</span>
              <span className="text-obsidian-muted">
                {isAr ? 'سوق الفحم، جدة البلد' : 'Charcoal Souq, Jeddah Al-Balad'}
              </span>
            </div>
            <span className="hidden font-mono text-[11px] tabular-nums text-obsidian-muted sm:inline" dir="ltr">
              {trademarks.length} SAIP MARKS · 750°C
            </span>
          </div>

          {/* Main hero focal lockup */}
          <div className="relative mx-auto flex w-full max-w-[1320px] flex-1 flex-col items-start justify-center px-4 py-12 sm:px-8 sm:py-16">
            <h1 className="max-w-2xl font-display text-[clamp(2.5rem,5.2vw,4.5rem)] font-bold leading-[1.18] text-obsidian-foreground">
              {isAr ? 'جمرةُ وقار، وهويةٌ تليق بمجلسك' : 'Quiet ember, heritage shaped for the majlis'}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-obsidian-muted sm:text-[17px]">
              {isAr
                ? 'نستعرض هنا النموذج الفاخر لموقع فحم النخلة قبل الإطلاق الرسمي: الفيلم التعريفي، ست لوحات مصوّرة، نبذة الدار، وخزانة العلامات التجارية المسجلة. لا يفتح الموقع تلقائياً — اضغط زر الدخول متى شئت.'
                : 'A curated preview of Palm Charcoal before public launch: brand film, six exhibition plates, house overview, and our SAIP-registered trademark vault. Entry is manual only.'}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onEnter}
                data-beta-enter-btn="hero"
                className="btn-gold min-h-[52px] px-8 py-3.5 text-sm sm:text-base whitespace-nowrap"
              >
                <span>{isAr ? 'دخول الموقع' : 'Enter Website'}</span>
                <EnterArrow className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('beta-film')}
                className="inline-flex min-h-[52px] items-center gap-2.5 border border-gold/45 bg-obsidian/55 px-7 py-3.5 text-sm font-semibold text-gold-hi whitespace-nowrap transition-colors duration-200 hover:border-gold hover:bg-obsidian-2"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'شاهد الفيلم التعريفي' : 'Screen the Film'}</span>
              </button>
            </div>
          </div>

          {/* Quiet lower monograph ledger + vertical scroll cue */}
          <div className="relative mx-auto flex w-full max-w-[1320px] items-end justify-between gap-6 border-t border-gold/15 px-4 py-5 text-xs text-obsidian-muted sm:px-8">
            <p className="max-w-lg text-[12px] text-obsidian-dim">
              {isAr
                ? 'الدخول إلى المتجر لا يتم تلقائياً؛ تبقى في هذه الصفحة حتى تضغط زر «دخول الموقع».'
                : 'The storefront never opens automatically. Proceed strictly by clicking Enter Website.'}
            </p>
            <button
              type="button"
              onClick={() => scrollTo('beta-film')}
              aria-label={isAr ? 'التمرير إلى الفيلم التعريفي' : 'Scroll to brand film'}
              className="hidden shrink-0 items-center gap-3 text-gold-hi transition-colors hover:text-ivory sm:inline-flex"
            >
              <span className="whitespace-nowrap">{isAr ? 'تصفّح المعرض' : 'Scroll to explore'}</span>
              <span className="scroll-cue-line block h-7 w-px bg-gold-hi" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 2. Gallery Screening Room (Brand Film) */}
        <section id="beta-film" className={`scroll-mt-20 border-b py-20 sm:py-28 ${sectionBase}`}>
          <div className="mx-auto max-w-[1220px] px-4 sm:px-8">
            <div className={`mb-10 flex flex-col gap-4 border-b pb-8 md:flex-row md:items-end md:justify-between ${isDark ? 'border-gold/15' : 'border-gold/25'}`}>
              <div>
                <p className={`text-xs font-medium ${accentInk}`}>
                  {isAr ? '01 · صالة العرض المرئي' : '01 · Screening Room'}
                </p>
                <h2 className={`mt-2 font-display text-3xl font-bold sm:text-5xl ${headingInk}`}>
                  {isAr ? 'من الجمرة إلى الضيافة' : 'From Ember to Hospitality'}
                </h2>
              </div>
              <p className={`max-w-md text-sm leading-relaxed ${bodyInk}`}>
                {isAr
                  ? 'أربعة فصول سينمائية بانتقالات هادئة وإيقاع جمر ذهبي، مع أشرطة تقدّم تفاعلية تتيح القفز إلى أي فصل أو المشاهدة بملء الشاشة.'
                  : 'Four motion chapters with serene crossfades, floating embers, and live segmented progress rails for instant chapter navigation.'}
              </p>
            </div>

            <BetaFilmPlayer images={FILM_IMAGES} isAr={isAr} isDark={isDark} />
          </div>
        </section>

        {/* 3. Curatorial 6-Plate Exhibition Gallery */}
        <section id="beta-gallery" className={`scroll-mt-20 border-b py-20 sm:py-28 ${sectionAlt}`}>
          <div className="mx-auto max-w-[1220px] px-4 sm:px-8">
            <div className={`mb-10 flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-end lg:justify-between ${isDark ? 'border-gold/15' : 'border-gold/25'}`}>
              <div>
                <p className={`text-xs font-medium ${accentInk}`}>
                  {isAr ? '02 · معرض اللوحات الفوتوغرافية' : '02 · Exhibition Gallery'}
                </p>
                <h2 className={`mt-2 font-display text-3xl font-bold sm:text-5xl ${headingInk}`}>
                  {isAr ? 'ست دراسات بصرية للهوية الجديدة' : 'Six Studies in Material & Heritage'}
                </h2>
              </div>

              {/* Interactive discipline filter tabs */}
              <div
                className={`flex flex-wrap items-center gap-1 border p-1 ${panelSurface}`}
                role="tablist"
                aria-label={isAr ? 'تصفية لوحات المعرض' : 'Filter gallery plates'}
              >
                {GALLERY_CATEGORIES.map((cat) => {
                  const active = galleryCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGalleryCategory(cat.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-gold text-obsidian'
                          : isDark
                            ? 'text-obsidian-muted hover:text-obsidian-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {isAr ? cat.labelAr : cat.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-12">
              {filteredPlates.map((item) => {
                const fullIdx = BETA_GALLERY_ITEMS.findIndex((p) => p.id === item.id);
                const useWide = galleryCategory === 'all' ? Boolean(item.wide) : false;
                return (
                  <figure
                    key={item.id}
                    className={
                      galleryCategory === 'all'
                        ? useWide
                          ? 'md:col-span-7'
                          : 'md:col-span-5'
                        : 'md:col-span-6'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(fullIdx)}
                      className={`group relative block w-full overflow-hidden border p-2 text-start transition-colors duration-300 hover:border-gold/60 sm:p-2.5 ${panelSurface}`}
                    >
                      <div className={`h-[270px] w-full overflow-hidden sm:h-[330px] lg:h-[380px] ${isDark ? 'bg-obsidian-2' : 'bg-muted'}`}>
                        <img
                          src={FILM_IMAGES[item.imageIndex]}
                          alt={isAr ? item.titleAr : item.titleEn}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                        />
                      </div>
                    </button>

                    <figcaption className={`mt-4 flex flex-col gap-1.5 border-b pb-4 ${isDark ? 'border-gold/15' : 'border-gold/25'}`}>
                      <div className={`flex items-center justify-between gap-3 text-[11px] ${accentInk}`}>
                        <span>{isAr ? item.metaAr : item.metaEn}</span>
                        <span className={`tabular-nums ${dimInk}`}>
                          {isAr ? item.noteAr : item.noteEn}
                        </span>
                      </div>
                      <h3 className={`font-display text-xl font-bold sm:text-2xl ${headingInk}`}>
                        {isAr ? item.titleAr : item.titleEn}
                      </h3>
                      <p className={`text-sm leading-relaxed ${bodyInk}`}>
                        {isAr ? item.captionAr : item.captionEn}
                      </p>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Editorial Manifesto & Accession Specification Ledger */}
        <section id="beta-about" className={`scroll-mt-20 border-b py-20 sm:py-28 ${sectionBase}`}>
          <div className="mx-auto max-w-[1220px] px-4 sm:px-8">
            {/* Monumental pull-quote framed by whisper-thin top/bottom hairlines */}
            <blockquote className={`mb-16 border-y py-10 text-center sm:mb-20 sm:py-14 ${isDark ? 'border-gold/20' : 'border-gold/30'}`}>
              <p className={`mx-auto max-w-3xl font-display text-2xl font-bold leading-relaxed sm:text-4xl ${headingInk}`}>
                {isAr
                  ? '«الجمرةُ الجيدة لا تُرى بلهبها، بل بثبات حرارتها وصفاء رمادها واحترامها لرائحة العود.»'
                  : '“Fine charcoal is measured not by flame, but by quiet heat, pale ash, and respect for pure oud.”'}
              </p>
              <footer className={`mt-5 text-xs ${accentInk}`}>
                {isAr ? 'ميثاق الجودة · دار فحم النخلة — جدة البلد' : 'Quality Charter · Palm Charcoal — Jeddah Al-Balad'}
              </footer>
            </blockquote>

            <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className={`text-xs font-medium ${accentInk}`}>
                  {isAr ? '03 · عن الدار والمنصة' : '03 · House & Platform'}
                </p>
                <h2 className={`mt-2 font-display text-3xl font-bold sm:text-4xl ${headingInk}`}>
                  {isAr
                    ? 'منصة موحّدة للتجزئة والضيافة والجملة والتصدير'
                    : 'One house serving retail, lounges, wholesale, and export'}
                </h2>
                <div className={`mt-6 space-y-4 text-sm leading-relaxed sm:text-[15px] ${bodyInk}`}>
                  <p>
                    {isAr
                      ? 'تجمع منصة فحم النخلة خطوط فحم جوز الهند، وفحم البخور سريع الاشتعال، وفحم المعسل، وفحم الشواء، مع مسارات مباشرة لطلبات الجملة وعروض أسعار الحاويات التصديرية.'
                      : 'Our platform brings together coconut shell cubes, quick-light incense discs, hookah charcoal, and BBQ lines alongside direct wholesale quotes and export container inquiries.'}
                  </p>
                  <p>
                    {isAr
                      ? 'صُمّم الإصدار الجديد ليكون سريعاً وثنائي اللغة بالكامل، مع أدلة فنية موثّقة واستوديو تفاعلي ثلاثي الأبعاد لفحص المكعب والعبوة قبل إتمام الطلب.'
                      : 'Built bilingual from the ground up with verified buying guides and an interactive 3D studio to inspect cube geometry and packaging prior to ordering.'}
                  </p>
                </div>

                <div className={`mt-8 flex flex-wrap items-center gap-5 border-t pt-6 text-sm ${isDark ? 'border-gold/15' : 'border-gold/25'}`}>
                  <Link
                    to="/studio-3d"
                    className={`inline-flex min-h-[42px] items-center gap-2 border px-4 py-2 font-semibold transition-colors ${
                      isDark
                        ? 'border-gold/40 text-gold-hi hover:border-gold hover:bg-obsidian-2'
                        : 'border-gold/55 text-gold-ink hover:border-gold hover:bg-muted'
                    }`}
                  >
                    <Box className="h-4 w-4" aria-hidden="true" />
                    <span>{isAr ? 'دخول استوديو الفحم 3D' : 'Open 3D Charcoal Studio'}</span>
                  </Link>
                  <span className={`text-xs tabular-nums ${bodyInk}`}>
                    {isAr
                      ? `ذروة الحرارة ${BENCHMARK_SPECS.heat.valueAr}`
                      : `Peak heat ${BENCHMARK_SPECS.heat.valueEn}`}
                  </span>
                </div>
              </div>

              {/* Museum-style accession specification ledger */}
              <div className="lg:col-span-7">
                <dl className={`grid grid-cols-1 border-t sm:grid-cols-2 ${isDark ? 'border-gold/25' : 'border-gold/35'}`}>
                  {facts.map((fact, idx) => (
                    <div
                      key={fact.id}
                      className={`flex flex-col justify-between border-b py-6 sm:px-6 ${isDark ? 'border-gold/15' : 'border-gold/25'}`}
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className={`text-xs font-medium ${bodyInk}`}>
                          {isAr ? fact.labelAr : fact.labelEn}
                        </dt>
                        <span className={`font-mono text-[11px] tabular-nums ${dimInk}`} dir="ltr">
                          {formatPlateNumber(idx)}
                        </span>
                      </div>
                      <dd
                        className={`mt-3 font-display text-4xl font-bold tabular-nums sm:text-5xl ${accentInk}`}
                        dir={fact.ltr ? 'ltr' : undefined}
                      >
                        {fact.value}
                      </dd>
                      <span className={`mt-2 text-xs ${dimInk}`}>
                        {isAr ? fact.noteAr : fact.noteEn}
                      </span>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Interactive SAIP Trademark Heritage Vault */}
        <section id="beta-trademarks" className={`scroll-mt-20 border-b py-20 sm:py-28 ${sectionAlt}`}>
          <div className="mx-auto max-w-[1220px] px-4 sm:px-8">
            <div className={`mb-10 flex flex-col gap-4 border-b pb-8 md:flex-row md:items-end md:justify-between ${isDark ? 'border-gold/15' : 'border-gold/25'}`}>
              <div>
                <p className={`text-xs font-medium ${accentInk}`}>
                  {isAr ? '04 · خزانة العلامات التجارية' : '04 · Trademark Vault'}
                </p>
                <h2 className={`mt-2 font-display text-3xl font-bold sm:text-5xl ${headingInk}`}>
                  {isAr
                    ? 'خمس علامات رسمية مسجّلة'
                    : 'Five SAIP-Registered Trademarks'}
                </h2>
              </div>
              <p className={`max-w-md text-sm leading-relaxed ${bodyInk}`}>
                {isAr
                  ? 'اختر أي علامة من الفهرس لعرض لوحتها الرسمية وبيانات التسجيل لدى الهيئة السعودية للملكية الفكرية (SAIP).'
                  : 'Select any mark in the ledger to inspect its official artwork and registration dossier from SAIP.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              {/* Numbered ledger selector */}
              <div
                className={`divide-y border-y lg:col-span-5 ${
                  isDark ? 'divide-gold/15 border-gold/25' : 'divide-gold/20 border-gold/35'
                }`}
                role="tablist"
                aria-label={isAr ? 'قائمة العلامات التجارية' : 'Registered trademark list'}
              >
                {trademarks.map((tm, idx) => {
                  const active = tm.id === selectedTm.id;
                  return (
                    <button
                      key={tm.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedTmId(tm.id)}
                      className={`flex w-full items-center justify-between gap-4 px-4 py-5 text-start transition-colors duration-200 ${
                        isDark
                          ? active
                            ? 'bg-obsidian-2 text-obsidian-foreground'
                            : 'text-obsidian-muted hover:bg-obsidian-2/50 hover:text-obsidian-foreground'
                          : active
                            ? 'bg-card text-foreground shadow-sm'
                            : 'text-muted-foreground hover:bg-card/60 hover:text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`font-mono text-xs tabular-nums ${active ? accentInk : dimInk}`}
                          dir="ltr"
                        >
                          {formatPlateNumber(idx)}
                        </span>
                        <div className="min-w-0">
                          <div className={`font-display text-xl font-bold truncate ${active ? accentInk : ''}`}>
                            {isAr ? tm.nameAr : tm.nameEn}
                          </div>
                          <div className={`text-xs truncate ${dimInk}`}>
                            {isAr ? tm.nameEn : tm.nameAr}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs tabular-nums ${bodyInk}`}
                        dir="ltr"
                      >
                        #{tm.registrationNo}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active trademark archival plaque */}
              <article
                className={`relative border p-6 sm:p-10 lg:col-span-7 ${cardSurface}`}
                data-testid="active-trademark-plaque"
              >
                <span className="pointer-events-none absolute start-3 top-3 h-4 w-4 border-s border-t border-gold/55" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-3 end-3 h-4 w-4 border-b border-e border-gold/55" aria-hidden="true" />

                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
                  <div className="flex h-36 w-36 shrink-0 items-center justify-center border border-gold/30 bg-ivory p-3.5 sm:h-44 sm:w-44">
                    <img
                      src={selectedTm.image}
                      alt={isAr ? selectedTm.nameAr : selectedTm.nameEn}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs ${accentInk}`}>
                      {selectedTm.niceClass} · {isAr ? 'مسجّلة لدى SAIP' : 'Registered with SAIP'}
                    </div>
                    <h3 className={`mt-1.5 font-display text-3xl font-bold sm:text-4xl ${headingInk}`}>
                      {isAr ? selectedTm.nameAr : selectedTm.nameEn}
                    </h3>
                    <div className={`mt-1 text-sm ${bodyInk}`}>
                      {isAr ? selectedTm.nameEn : selectedTm.nameAr}
                    </div>
                    <div className="mt-4 flex items-center gap-2.5">
                      <span className={`text-[11px] ${dimInk}`}>
                        {isAr ? 'ألوان العلامة:' : 'Official colors:'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {selectedTm.colors.map((c) => (
                          <span
                            key={c}
                            className="h-4 w-4 border border-gold/35"
                            style={{ backgroundColor: c }}
                            title={c}
                            aria-label={c}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <p className={`mt-7 border-t pt-6 text-sm leading-relaxed ${isDark ? 'border-gold/15' : 'border-gold/25'} ${bodyInk}`}>
                  {selectedTm.descriptionAr}
                </p>

                <dl className={`mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-6 text-xs sm:grid-cols-3 ${isDark ? 'border-gold/15' : 'border-gold/25'}`}>
                  <div>
                    <dt className={dimInk}>{isAr ? 'رقم التسجيل' : 'Registration No.'}</dt>
                    <dd className={`mt-1 font-mono text-sm font-semibold tabular-nums ${accentInk}`} dir="ltr">
                      #{selectedTm.registrationNo}
                    </dd>
                  </div>
                  <div>
                    <dt className={dimInk}>{isAr ? 'تاريخ التسجيل' : 'Registered (AH)'}</dt>
                    <dd className={`mt-1 font-mono text-sm tabular-nums ${headingInk}`} dir="ltr">
                      {selectedTm.registeredHijri}
                    </dd>
                  </div>
                  <div>
                    <dt className={dimInk}>{isAr ? 'تاريخ الانتهاء' : 'Expires (AH)'}</dt>
                    <dd className={`mt-1 font-mono text-sm tabular-nums ${headingInk}`} dir="ltr">
                      {selectedTm.expiresHijri}
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <dt className={dimInk}>{isAr ? 'المالك المسجّل والعنوان' : 'Registered Owner'}</dt>
                    <dd className={`mt-1 text-sm ${headingInk}`}>
                      {selectedTm.ownerAr} — {selectedTm.addressAr}
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </div>
        </section>

        {/* 6. Quiet Closing Chamber — Explicit Manual Entry */}
        <section className={`py-24 sm:py-32 ${isDark ? 'bg-obsidian' : 'bg-background'}`}>
          <div
            className={`relative mx-auto flex max-w-[780px] flex-col items-center border px-6 py-16 text-center sm:px-12 sm:py-20 ${
              isDark ? 'border-gold/20 bg-obsidian-2/30' : 'border-gold/30 bg-card shadow-card'
            }`}
          >
            <span className="pointer-events-none absolute start-3 top-3 h-5 w-5 border-s border-t border-gold/55" aria-hidden="true" />
            <span className="pointer-events-none absolute end-3 top-3 h-5 w-5 border-e border-t border-gold/55" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-3 start-3 h-5 w-5 border-b border-s border-gold/55" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-3 end-3 h-5 w-5 border-b border-e border-gold/55" aria-hidden="true" />

            <BrandLogo variant="badge" width={68} height={68} className="h-[68px] w-[68px]" />
            <h2 className={`mt-7 font-display text-3xl font-bold sm:text-5xl ${headingInk}`}>
              {isAr ? 'تفضّل بدخول المتجر الكامل' : 'Step inside the full storefront'}
            </h2>
            <p className={`mt-4 max-w-lg text-sm leading-relaxed sm:text-base ${bodyInk}`}>
              {isAr
                ? 'بالضغط على الزر أدناه تنتقل مباشرة إلى الصفحة الرئيسية لمتجر فحم النخلة بكل تفاصيل المنتجات وطلبات الجملة والتصدير.'
                : 'Click below to enter the complete Palm Charcoal storefront with product specifications, wholesale inquiries, and export guides.'}
            </p>
            <button
              type="button"
              onClick={onEnter}
              data-beta-enter-btn="footer"
              className="btn-gold mt-9 min-h-[54px] px-10 py-3.5 text-base whitespace-nowrap"
            >
              <span>{isAr ? 'دخول الموقع' : 'Enter Website'}</span>
              <EnterArrow className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className={`border-t py-8 ${sectionBase}`}>
        <div className={`mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-4 text-xs sm:flex-row sm:px-8 ${dimInk}`}>
          <span>
            {isAr
              ? `© ${new Date().getFullYear()} فحم النخلة — جدة البلد، المملكة العربية السعودية`
              : `© ${new Date().getFullYear()} Palm Charcoal — Jeddah Al-Balad, Saudi Arabia`}
          </span>
          <span className="flex items-center gap-3">
            <Link to="/studio-3d" className={`transition-colors ${isDark ? 'hover:text-gold-hi' : 'hover:text-gold-ink'}`}>
              {isAr ? 'استوديو 3D' : '3D Studio'}
            </Link>
            <span aria-hidden="true">·</span>
            <span>{isAr ? 'نموذج معاينة تجريبي' : 'Preview Edition'}</span>
          </span>
        </div>
      </footer>

      {/* Darkroom Gallery Lightbox */}
      {activeLightbox && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/96 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? activeLightbox.titleAr : activeLightbox.titleEn}
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label={isAr ? 'إغلاق الصورة' : 'Close image'}
            className="absolute end-4 top-4 inline-flex h-11 w-11 items-center justify-center border border-gold/40 bg-obsidian-2 text-obsidian-foreground transition-colors hover:border-gold hover:text-gold-hi"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx - 1 + BETA_GALLERY_ITEMS.length) % BETA_GALLERY_ITEMS.length);
            }}
            aria-label={isAr ? 'الصورة السابقة' : 'Previous image'}
            className="absolute start-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center border border-gold/30 bg-obsidian-2 text-obsidian-foreground transition-colors hover:border-gold hover:text-gold-hi"
          >
            {isAr ? <ChevronRight className="h-5 w-5" aria-hidden="true" /> : <ChevronLeft className="h-5 w-5" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx + 1) % BETA_GALLERY_ITEMS.length);
            }}
            aria-label={isAr ? 'الصورة التالية' : 'Next image'}
            className="absolute end-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center border border-gold/30 bg-obsidian-2 text-obsidian-foreground transition-colors hover:border-gold hover:text-gold-hi"
          >
            {isAr ? <ChevronLeft className="h-5 w-5" aria-hidden="true" /> : <ChevronRight className="h-5 w-5" aria-hidden="true" />}
          </button>

          <div
            className="mx-auto flex max-w-4xl flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border border-gold/25 bg-obsidian-2 p-2">
              <img
                src={FILM_IMAGES[activeLightbox.imageIndex]}
                alt={isAr ? activeLightbox.titleAr : activeLightbox.titleEn}
                referrerPolicy="no-referrer"
                className="max-h-[70dvh] w-full bg-obsidian object-contain"
              />
            </div>
            <div className="flex flex-col items-center gap-1.5 text-center">
              <span className="font-mono text-xs tabular-nums text-gold-hi" dir="ltr">
                {formatPlateNumber(lightboxIdx)} / {formatPlateNumber(BETA_GALLERY_ITEMS.length - 1)} ·{' '}
                {isAr ? activeLightbox.noteAr : activeLightbox.noteEn}
              </span>
              <h3 className="font-display text-2xl font-bold text-obsidian-foreground">
                {isAr ? activeLightbox.titleAr : activeLightbox.titleEn}
              </h3>
              <p className="max-w-xl text-sm text-obsidian-muted">
                {isAr ? activeLightbox.captionAr : activeLightbox.captionEn}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
