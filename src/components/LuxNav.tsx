import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X, ShoppingCart, User, LogOut, ChevronDown, Search, Truck, Moon, Sun, Pause, Play, SlidersHorizontal } from 'lucide-react';
import { LanguageToggle } from './LanguageToggle';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { PWAInstallButton } from './PWAInstallButton';
import { patchSiteTemplate, useSiteTemplate } from '@/lib/siteTemplate';
import { useReadingPreferences } from '@/lib/readingPreferences';

// Modals (and their PDF/forms dependencies) load only when first opened.
const OrderModal = lazy(() => import('./OrderModal').then((m) => ({ default: m.OrderModal })));
const QuoteBuilder = lazy(() => import('./QuoteBuilder').then((m) => ({ default: m.QuoteBuilder })));
const GlobalSearchModal = lazy(() => import('./GlobalSearchModal'));

type MegaItem = { to: string; titleAr: string; titleEn: string; descAr?: string; descEn?: string };

type NavEntry =
  | { type: 'link'; to: string; key: string }
  | { type: 'mega'; key: string; to: string; columns: MegaItem[] };

const navItems: NavEntry[] = [
  { type: 'link', to: '/', key: 'nav.home' },
  {
    type: 'mega',
    key: 'nav.products',
    to: '/products',
    columns: [
      { to: '/products/al-nakhla-coal', titleAr: 'فحم النخلة للبخور', titleEn: 'Al Nakhla Incense Coal', descAr: '80 قرصاً سريع الاشتعال — صور المنتج الأصلية', descEn: '80 quick-light discs — authentic gallery' },
      { to: '/products', titleAr: 'كل المنتجات', titleEn: 'All Products', descAr: 'تشكيلة فحم النخلة الكاملة', descEn: 'Full Palm Charcoal range' },
      { to: '/catalog', titleAr: 'الكتالوج PDF', titleEn: 'Catalog PDF', descAr: 'كتالوج مطبوع للجملة', descEn: 'Printable wholesale catalog' },
      { to: '/wholesale', titleAr: 'الجملة', titleEn: 'Wholesale', descAr: 'أسعار وشروط الجملة', descEn: 'B2B pricing & terms' },
      { to: '/export', titleAr: 'التصدير', titleEn: 'Export', descAr: 'حلول التصدير الدولية', descEn: 'Global export solutions' },
    ],
  },
  { type: 'link', to: '/about', key: 'nav.about' },
  { type: 'link', to: '/quality', key: 'nav.quality' },
  {
    type: 'mega',
    key: 'nav.knowledge',
    to: '/articles',
    columns: [
      { to: '/uses', titleAr: 'الاستخدامات', titleEn: 'Uses', descAr: 'شيشة، شواء، مطاعم', descEn: 'Shisha, BBQ, restaurants' },
      { to: '/trademarks', titleAr: 'علاماتنا', titleEn: 'Trademarks', descAr: '٥ علامات مسجّلة', descEn: '5 registered marks' },
      { to: '/articles', titleAr: 'المقالات', titleEn: 'Articles', descAr: 'مدوّنة الفحم الفاخر', descEn: 'Premium charcoal blog' },
    ],
  },
  { type: 'link', to: '/contact', key: 'nav.contact' },
];

export function LuxNav() {
  const { t, i18n } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [activeMega, setActiveMega] = useState<string | null>(null);
  const tpl = useSiteTemplate();
  const isDarkSkin = tpl.skin === 'majlis-obsidian';
  const { reduceMotion, toggleReduceMotion, isLargeText, toggleLargeText } = useReadingPreferences();
  const closeTimer = useRef<number | null>(null);
  const prefsRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    const onCmdK = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onCmdK);
    return () => window.removeEventListener('keydown', onCmdK);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setActiveMega(null);
    setPrefsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!prefsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
        setPrefsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrefsOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [prefsOpen]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isAr = i18n.language?.startsWith('ar');

  const openMega = (key: string) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setActiveMega(key);
  };
  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setActiveMega(null), 140);
  };

  return (
    <>
      <nav
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 lux-emerald-nav surface-dark ${
          tpl.headerStyle === 'floating'
            ? 'lux-nav-floating'
            : tpl.headerStyle === 'solid'
              ? 'lux-nav-solid'
              : ''
        } ${scrolled ? 'shadow-[0_12px_40px_-20px_rgba(0,0,0,0.8)]' : ''}`}
        aria-label={isAr ? 'القائمة الرئيسية' : 'Main navigation'}
        onMouseLeave={scheduleClose}
      >
        <div className={`container flex items-center justify-between gap-2 sm:gap-4 lg:gap-6 transition-[height] duration-500 ${scrolled ? 'h-[56px] md:h-[60px]' : 'h-[var(--nav-h)]'}`}>
          <Link to="/" className="group flex items-center gap-2 sm:gap-3 shrink-0 min-w-0" aria-label={isAr ? 'فحم النخلة — الرئيسية' : 'Palm Charcoal — Home'} data-brand-anchor>
            <BrandLogo
              eager
              variant="badge"
              width={44}
              height={44}
              alt=""
              className={`transition-all duration-500 group-hover:scale-105 shrink-0 ${scrolled ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-9 w-9 sm:h-10 sm:w-10 lg:h-11 lg:w-11'}`}
            />
            <span className="flex flex-col leading-none min-w-0">
              <span className={`lux-emerald-wordmark whitespace-nowrap transition-all duration-500 ${scrolled ? 'text-lg sm:text-xl' : 'text-lg sm:text-[1.35rem] lg:text-[1.6rem]'}`}>
                {isAr ? 'فحم النخلة' : 'Palm Charcoal'}
              </span>
              <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.32em] text-gold md:block" dir="ltr">
                {isAr ? 'Palm Charcoal' : 'فحم النخلة'}
              </span>
            </span>
          </Link>

          {/* Desktop nav — gold underline links */}
          <ul className="hidden lg:flex flex-nowrap items-center gap-7 xl:gap-10">
            {navItems.map((item) => {
              if (item.type === 'link') {
                return (
                  <li key={item.to} onMouseEnter={() => setActiveMega(null)}>
                    <NavLink to={item.to} end={item.to === '/'} className="block">
                      {({ isActive }) => (
                        <span className="lux-emerald-link font-arabic" data-active={isActive}>
                          {t(item.key)}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              }
              const expanded = activeMega === item.key;
              const childActive = item.columns.some((c) => location.pathname === c.to || location.pathname.startsWith(c.to + '/'));
              return (
                <li
                  key={item.key}
                  className="relative"
                  onMouseEnter={() => openMega(item.key)}
                  onFocus={() => openMega(item.key)}
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-haspopup="true"
                    onClick={() => setActiveMega(expanded ? null : item.key)}
                    className="block"
                  >
                    <span
                      className="lux-emerald-link font-arabic inline-flex items-center gap-1"
                      data-active={childActive || expanded}
                    >
                      {t(item.key)}
                      <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={isAr ? 'بحث فوري في الموقع' : 'Search site'}
              title={isAr ? 'بحث فوري (Ctrl+K)' : 'Quick Search (Ctrl+K)'}
              className="lux-emerald-icon-btn w-11 h-11"
            >
              <Search className="w-4 h-4" />
            </button>
            <div className="relative hidden md:block" ref={prefsRef}>
              <button
                type="button"
                onClick={() => setPrefsOpen((v) => !v)}
                aria-expanded={prefsOpen}
                aria-haspopup="true"
                data-testid="toggle-display-prefs"
                aria-label={isAr ? 'تفضيلات العرض والقراءة' : 'Display & reading preferences'}
                title={isAr ? 'تفضيلات العرض' : 'Display preferences'}
                className={`lux-emerald-icon-btn w-11 h-11 ${
                  prefsOpen || reduceMotion || isLargeText ? 'text-gold-ink border-gold/50' : ''
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {prefsOpen && (
                <div
                  role="menu"
                  aria-label={isAr ? 'تفضيلات العرض والقراءة' : 'Display & reading preferences'}
                  className="surface-dark absolute end-0 top-full mt-3 w-64 rounded-xl border border-gold/30 bg-dark p-3 text-dark-foreground shadow-2xl z-[70]"
                >
                  <div className="mb-2 px-2 pb-2 border-b border-gold/20 text-[11px] font-semibold text-gold-ink font-arabic">
                    {isAr ? 'تفضيلات العرض والقراءة' : 'Display Preferences'}
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="toggle-theme"
                      onClick={() =>
                        patchSiteTemplate({ skin: isDarkSkin ? 'palm-ivory' : 'majlis-obsidian' })
                      }
                      className="flex w-full min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-dark-foreground hover:bg-gold/10 transition-colors font-arabic"
                    >
                      <span className="inline-flex items-center gap-2">
                        {isDarkSkin ? <Sun className="w-4 h-4 text-gold-ink" /> : <Moon className="w-4 h-4 text-gold-ink" />}
                        {isAr ? 'مظهر الموقع' : 'Theme'}
                      </span>
                      <span className="text-[11px] text-dark-muted">
                        {isDarkSkin ? (isAr ? 'داكن' : 'Dark') : (isAr ? 'فاتح' : 'Light')}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-testid="toggle-font-size"
                      aria-pressed={isLargeText}
                      onClick={toggleLargeText}
                      className={`flex w-full min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors font-arabic ${
                        isLargeText ? 'bg-gold/15 text-gold-ink' : 'text-dark-foreground hover:bg-gold/10'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span dir="ltr" className="w-4 text-center font-mono font-bold text-gold-ink">
                          {isLargeText ? 'A−' : 'A+'}
                        </span>
                        {isAr ? 'حجم النص' : 'Text size'}
                      </span>
                      <span className="text-[11px] text-dark-muted">
                        {isLargeText ? (isAr ? 'كبير' : 'Large') : (isAr ? 'عادي' : 'Default')}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-testid="toggle-motion"
                      aria-pressed={reduceMotion}
                      onClick={toggleReduceMotion}
                      className={`flex w-full min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors font-arabic ${
                        reduceMotion ? 'bg-gold/15 text-gold-ink' : 'text-dark-foreground hover:bg-gold/10'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        {reduceMotion ? <Play className="w-4 h-4 text-gold-ink" /> : <Pause className="w-4 h-4 text-gold-ink" />}
                        {isAr ? 'الحركة البصرية' : 'Motion'}
                      </span>
                      <span className="text-[11px] text-dark-muted">
                        {reduceMotion ? (isAr ? 'هادئة' : 'Paused') : (isAr ? 'مفعّلة' : 'Active')}
                      </span>
                    </button>
                  </div>
                  <div className="mt-2 pt-2 border-t border-gold/20 empty:hidden empty:mt-0 empty:pt-0 empty:border-0">
                    <PWAInstallButton variant="drawer" onActionDone={() => setPrefsOpen(false)} />
                  </div>
                </div>
              )}
            </div>
            <AccountButton />
            <CartButton />

            <LanguageToggle compact />
            <button
              onClick={() => setOrderOpen(true)}
              className="hidden md:inline-flex btn-gold !min-h-10 !px-4 lg:!px-5 !py-2 !text-sm whitespace-nowrap ms-1 lg:ms-2"
            >
              {t('nav.order')}
            </button>
            <button
              className="lg:hidden lux-emerald-icon-btn w-11 h-11"
              onClick={() => setOpen(true)}
              aria-label={isAr ? 'فتح القائمة' : 'Open menu'}
              aria-expanded={open}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Megamenu panel */}
        <div
          className={`hidden lg:block absolute inset-x-0 top-full transition-all duration-300 ${
            activeMega ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
          onMouseEnter={() => activeMega && openMega(activeMega)}
          onMouseLeave={scheduleClose}
        >
          <div className="container pt-3">
            <div className="lux-emerald-mega rounded-sm p-6 shadow-2xl">
              {navItems.map((item) => {
                if (item.type !== 'mega' || activeMega !== item.key) return null;
                return (
                  <div key={item.key} className="grid grid-cols-[1fr_2fr] gap-6">
                    {/* Eyebrow column */}
                    <div className="hidden md:flex flex-col justify-between border-e border-gold/25 pe-6">
                      <div>
                        <div className="text-xs uppercase tracking-[0.28em] text-gold font-arabic mb-3">
                          {isAr ? 'القائمة' : 'Menu'}
                        </div>
                        <div className="lux-emerald-wordmark text-3xl xl:text-4xl">
                          {t(item.key)}
                        </div>
                        <div className="mt-3 text-sm text-dark-muted font-arabic leading-relaxed max-w-[24ch]">
                          {isAr
                            ? 'استكشف تشكيلتنا الفاخرة وخدمات الجملة والتصدير من فحم النخلة.'
                            : 'Explore our premium range, wholesale and export services from Palm Charcoal.'}
                        </div>
                      </div>
                      <Link
                        to={item.to}
                        onClick={() => setActiveMega(null)}
                        className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm text-gold-hi hover:text-gold transition-colors font-arabic"
                      >
                        {isAr ? 'عرض الكل ←' : 'View all →'}
                      </Link>
                    </div>

                    {/* Items grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.columns.map((col) => (
                        <NavLink
                          key={col.to}
                          to={col.to}
                          end
                          onClick={() => setActiveMega(null)}
                          className={({ isActive }) =>
                            `lux-emerald-mega-item group ${isActive ? 'is-active' : ''}`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <div className={`text-sm font-semibold font-arabic transition-colors ${isActive ? 'text-gold-hi' : 'text-dark-foreground group-hover:text-gold-hi'}`}>
                                {isAr ? col.titleAr : col.titleEn}
                              </div>
                              <div className="text-[13px] text-dark-muted mt-1 font-arabic">
                                {isAr ? col.descAr : col.descEn}
                              </div>
                            </>
                          )}
                        </NavLink>
                      ))}
                      <button
                        onClick={() => { setActiveMega(null); setQuoteOpen(true); }}
                        className="lux-emerald-mega-item lux-emerald-mega-cta group text-start"
                      >
                        <div className="text-sm font-semibold text-gold-hi font-arabic">
                          {isAr ? 'طلب عرض سعر' : 'Request a quote'}
                        </div>
                        <div className="text-[13px] text-dark-muted mt-1 font-arabic">
                          {isAr ? 'مخصّص للجملة والتصدير' : 'Tailored for B2B & export'}
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden transition-opacity duration-500 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
          tabIndex={-1}
          className="absolute inset-0 bg-foreground/45"
          onClick={() => setOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'القائمة' : 'Menu'}
          className={`surface-dark absolute top-0 start-0 flex h-dvh w-[88vw] max-w-[360px] md:max-w-[420px] flex-col bg-dark text-dark-foreground border-e border-gold/20 ${
            open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
          } transition-transform duration-500 ease-out p-5 sm:p-6 pb-safe overflow-y-auto shadow-2xl`}
        >
          <div className="flex items-center justify-between mb-5">
            <span className="flex items-center gap-3">
              <BrandLogo variant="badge" width={40} height={40} alt="" className="h-10 w-10" />
              <span className="lux-emerald-wordmark text-2xl">{isAr ? 'فحم النخلة' : 'Palm Charcoal'}</span>
            </span>
            <button
              className="w-11 h-11 rounded-full border border-gold/30 flex items-center justify-center text-gold"
              onClick={() => setOpen(false)}
              aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => { setOpen(false); setSearchOpen(true); }}
            className="mb-4 flex items-center gap-2.5 w-full min-h-11 rounded-xl border border-gold/25 bg-background/40 px-3.5 text-sm text-dark-muted hover:border-gold/50 transition"
          >
            <Search className="w-4 h-4 text-gold-ink shrink-0" />
            <span>{isAr ? 'ابحث في المنتجات والمقالات...' : 'Search products & articles...'}</span>
          </button>
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.type === 'link' ? item.to : item.key}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center border-b border-gold/10 font-display text-xl ${
                      isActive ? 'text-gold-ink' : 'text-dark-foreground'
                    }`
                  }
                >
                  {t(item.key)}
                </NavLink>
                {item.type === 'mega' && (
                  <ul className="ps-3 py-1">
                    {item.columns.map((col) => (
                      <li key={col.to}>
                        <NavLink
                          to={col.to}
                          end
                          className={({ isActive }) =>
                            `flex min-h-11 items-center text-[15px] font-arabic transition-colors ${isActive ? 'text-gold-ink font-semibold' : 'text-dark-muted hover:text-gold-ink'}`
                          }
                        >
                          {isAr ? col.titleAr : col.titleEn}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-auto space-y-2.5 pt-6 pb-4">
            <button
              type="button"
              onClick={() =>
                patchSiteTemplate({ skin: isDarkSkin ? 'palm-ivory' : 'majlis-obsidian' })
              }
              className="flex w-full items-center justify-center gap-2 min-h-11 rounded-lg border border-gold/30 text-xs font-medium text-dark-foreground hover:bg-gold/10 transition"
            >
              {isDarkSkin ? <Sun className="w-4 h-4 text-gold-hi" /> : <Moon className="w-4 h-4 text-gold-hi" />}
              {isDarkSkin ? (isAr ? 'التبديل إلى الوضع الفاتح' : 'Switch to Light Mode') : (isAr ? 'التبديل إلى الوضع الداكن الفاخر' : 'Switch to Dark Mode')}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleReduceMotion}
                aria-pressed={reduceMotion}
                className={`flex items-center justify-center gap-1.5 min-h-11 rounded-lg border text-xs font-medium transition ${
                  reduceMotion
                    ? 'border-gold bg-gold/15 text-gold-ink'
                    : 'border-gold/30 text-dark-foreground hover:bg-gold/10'
                }`}
              >
                {reduceMotion ? <Play className="w-3.5 h-3.5 text-gold-ink" /> : <Pause className="w-3.5 h-3.5 text-gold-ink" />}
                {reduceMotion ? (isAr ? 'تشغيل الحركة' : 'Resume motion') : (isAr ? 'إيقاف الحركة' : 'Pause motion')}
              </button>
              <button
                type="button"
                onClick={toggleLargeText}
                aria-pressed={isLargeText}
                className={`flex items-center justify-center gap-1.5 min-h-11 rounded-lg border text-xs font-medium transition ${
                  isLargeText
                    ? 'border-gold bg-gold/15 text-gold-ink'
                    : 'border-gold/30 text-dark-foreground hover:bg-gold/10'
                }`}
              >
                <span dir="ltr" className="font-mono font-bold text-gold-ink">{isLargeText ? 'A−' : 'A+'}</span>
                {isLargeText ? (isAr ? 'خط عادي' : 'Normal text') : (isAr ? 'تكبير الخط' : 'Larger text')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/track"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-1.5 min-h-11 rounded-lg border border-gold/30 text-xs font-medium text-dark-foreground hover:bg-gold/10 transition"
              >
                <Truck className="w-4 h-4 text-gold-ink" />
                {isAr ? 'تتبع الطلب' : 'Track Order'}
              </Link>
              <Link
                to="/portal/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-1.5 min-h-11 rounded-lg border border-gold/30 text-xs font-medium text-dark-foreground hover:bg-gold/10 transition"
              >
                <User className="w-4 h-4 text-gold-ink" />
                {isAr ? 'بوابة العملاء' : 'Portal'}
              </Link>
            </div>
            <PWAInstallButton variant="drawer" onActionDone={() => setOpen(false)} />
            <button onClick={() => { setOpen(false); setOrderOpen(true); }} className="btn-gold w-full min-h-12">
              {t('nav.order')}
            </button>
            <button
              onClick={() => { setOpen(false); setQuoteOpen(true); }}
              className="btn-ghost-gold w-full min-h-12"
            >
              {isAr ? 'طلب عرض سعر' : 'Request a quote'}
            </button>
          </div>
        </aside>
      </div>
      <Suspense fallback={null}>
        {orderOpen && <OrderModal open={orderOpen} onOpenChange={setOrderOpen} />}
        {quoteOpen && <QuoteBuilder open={quoteOpen} onOpenChange={setQuoteOpen} />}
        {searchOpen && <GlobalSearchModal open={searchOpen} onOpenChange={setSearchOpen} />}
      </Suspense>
    </>
  );
}

function AccountButton() {
  const { user, signOut } = useAuth();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  if (!user) {
    return (
      <Link
        to="/portal/login"
        aria-label={isAr ? 'دخول العملاء' : 'Customer login'}
        className="hidden md:inline-flex lux-emerald-icon-btn w-11 h-11"
      >
        <User className="w-4 h-4" />
      </Link>
    );
  }
  return (
    <div className="hidden md:inline-flex items-center gap-1">
      <Link
        to="/portal"
        aria-label={isAr ? 'حسابي ولوحة الطلبات' : 'My account & orders'}
        title={user.email ?? ''}
        className="lux-emerald-icon-btn w-11 h-11"
      >
        <User className="w-4 h-4" />
      </Link>
      <button
        onClick={signOut}
        aria-label={isAr ? 'تسجيل الخروج' : 'Sign out'}
        className="lux-emerald-icon-btn w-11 h-11"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}

function CartButton() {
  const { count, setOpen } = useCart();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={isAr ? 'السلة' : 'Cart'}
      className="relative lux-emerald-icon-btn w-11 h-11"
    >
      <ShoppingCart className="w-4 h-4" />
      {count > 0 && (
        <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-[hsl(var(--gold-hi))] text-[11px] font-bold text-[hsl(var(--dark))] grid place-items-center">
          {count}
        </span>
      )}
    </button>
  );
}

