import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Check,
  LayoutPanelTop,
  Moon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {
  HERO_LAYOUTS,
  STORE_SKINS,
  patchSiteTemplate,
  resetSiteTemplate,
  useSiteTemplate,
  type CardStyle,
  type DensityStyle,
  type FontScaleStyle,
  type HeaderStyle,
  type RadiusStyle,
} from '@/lib/siteTemplate';
import { tx } from '@/i18n/tx';

/**
 * Scroll Progress Hairline — ultra-lightweight 2.5px gold bar along top edge.
 */
export function StoreScrollProgress() {
  const tpl = useSiteTemplate();
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (!tpl.enableScrollProgress) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        setPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [tpl.enableScrollProgress]);

  if (!tpl.enableScrollProgress || pct < 1) return null;

  return <div className="store-scroll-progress print:hidden" style={{ width: `${pct}%` }} aria-hidden />;
}

/**
 * Live Modern Template Customizer Drawer — lets users/owners test & switch skins,
 * dark mode, hero layouts, floating header, corner radius, density, and font scale live.
 */
export function TemplateCustomizerDrawer() {
  const tpl = useSiteTemplate();
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const [open, setOpen] = useState(false);

  if (!tpl.showQuickCustomizer) return null;

  const isDark = tpl.skin === 'majlis-obsidian';

  return (
    <>
      {/* Subtle vertical edge trigger on desktop/tablet; compact pill on mobile */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={ar ? 'تخصيص قالب الموقع' : tx('Customize site template')}
        className="print:hidden fixed bottom-[76px] start-3 lg:bottom-6 lg:start-5 z-40 inline-flex items-center gap-2 rounded-brand-md border border-gold/40 bg-surface/95 px-3 py-2 text-xs font-semibold text-foreground shadow-card backdrop-blur-md transition-transform hover:-translate-y-0.5 hover:border-gold"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-gold-ink" aria-hidden />
        <span className="hidden sm:inline">{ar ? 'تخصيص القالب' : tx('Customize')}</span>
      </button>

      {open && (
        <div
          className="print:hidden fixed inset-0 z-[90] flex justify-start bg-black/45 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={ar ? 'خيارات قالب الموقع الحديثة' : tx('Modern Template Options')}
            onClick={(e) => e.stopPropagation()}
            className="h-dvh w-full max-w-[360px] overflow-y-auto border-e border-border bg-surface text-foreground shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-surface/95 px-5 py-4 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-gold-ink" />
                <h2 className="!font-body text-sm font-bold">
                  {ar ? 'خيارات قالب الموقع الحديثة' : tx('Modern Template Options')}
                </h2>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    patchSiteTemplate({ skin: isDark ? 'palm-ivory' : 'majlis-obsidian' });
                  }}
                  aria-label={ar ? 'تبديل الوضع الليلي والنهاري' : tx('Toggle dark mode')}
                  className="grid h-9 w-9 place-items-center rounded-brand-sm border border-border hover:border-gold transition"
                >
                  {isDark ? <Sun className="h-4 w-4 text-gold-hi" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={ar ? 'إغلاق' : tx('Close')}
                  className="grid h-9 w-9 place-items-center rounded-brand-sm border border-border hover:border-gold transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-6 flex-1">
              {/* 1. Luxury Theme Skins */}
              <section className="space-y-2.5">
                <div className="text-xs font-bold text-muted-foreground">
                  {ar ? '1. الطابع اللوني والمظهر' : tx('1. Luxury Theme Skin')}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {STORE_SKINS.map((s) => {
                    const active = tpl.skin === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patchSiteTemplate({ skin: s.id })}
                        className={`flex items-center gap-3 rounded-brand-md border p-2.5 text-start transition ${
                          active
                            ? 'border-gold bg-gold/10'
                            : 'border-border bg-background/60 hover:border-gold/50'
                        }`}
                      >
                        <div className="flex -space-x-1 rtl:space-x-reverse shrink-0">
                          {s.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-6 w-6 rounded-full border border-black/15"
                              style={{ background: hex }}
                            />
                          ))}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold">{ar ? s.nameAr : tx(s.nameEn)}</div>
                          <div className="text-[11px] text-muted-foreground truncate">{s.descAr}</div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-gold-ink" />}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Hero Layout */}
              <section className="space-y-2.5">
                <div className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <LayoutPanelTop className="h-3.5 w-3.5" />
                  {ar ? '2. تخطيط الواجهة الرئيسية' : tx('2. Hero Layout')}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {HERO_LAYOUTS.map((layout) => {
                    const active = tpl.heroLayout === layout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => patchSiteTemplate({ heroLayout: layout.id })}
                        className={`rounded-brand-md border p-3 text-start transition ${
                          active
                            ? 'border-gold bg-gold/10'
                            : 'border-border bg-background/60 hover:border-gold/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">
                            {ar ? layout.nameAr : tx(layout.nameEn)}
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-gold-ink" />}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                          {layout.descAr}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Header Style */}
              <SegmentedGroup<HeaderStyle>
                title={ar ? '3. نمط شريط التنقل العلوي' : tx('3. Navigation Header')}
                value={tpl.headerStyle}
                onChange={(headerStyle) => patchSiteTemplate({ headerStyle })}
                options={[
                  { id: 'glass', label: ar ? 'زجاجي' : tx('Glass') },
                  { id: 'floating', label: ar ? 'عائم عصري' : tx('Floating') },
                  { id: 'solid', label: ar ? 'صلب' : tx('Solid') },
                ]}
              />

              {/* 4. Corner Geometry */}
              <SegmentedGroup<RadiusStyle>
                title={ar ? '4. انحناء الحواف والبطاقات' : tx('4. Corner Geometry')}
                value={tpl.radiusStyle}
                onChange={(radiusStyle) => patchSiteTemplate({ radiusStyle })}
                options={[
                  { id: 'architectural', label: ar ? 'معماري حاد' : tx('Sharp') },
                  { id: 'modern', label: ar ? 'عصري' : tx('Modern') },
                  { id: 'soft', label: ar ? 'ناعم' : tx('Soft') },
                ]}
              />

              {/* 5. Card Style */}
              <SegmentedGroup<CardStyle>
                title={ar ? '5. تصميم بطاقات المنتجات' : tx('5. Product Cards')}
                value={tpl.cardStyle}
                onChange={(cardStyle) => patchSiteTemplate({ cardStyle })}
                options={[
                  { id: 'elevated', label: ar ? 'بظلال' : tx('Elevated') },
                  { id: 'bordered', label: ar ? 'حدود دقيقة' : tx('Bordered') },
                  { id: 'minimal', label: ar ? 'بسيط' : tx('Minimal') },
                ]}
              />

              {/* 6. Density & Typography */}
              <div className="grid grid-cols-2 gap-3">
                <SegmentedGroup<DensityStyle>
                  title={ar ? 'كثافة العرض' : tx('Density')}
                  value={tpl.density}
                  onChange={(density) => patchSiteTemplate({ density })}
                  options={[
                    { id: 'comfortable', label: ar ? 'رحب' : tx('Airy') },
                    { id: 'compact', label: ar ? 'مكثف' : tx('Compact') },
                  ]}
                />
                <SegmentedGroup<FontScaleStyle>
                  title={ar ? 'حجم الخط' : tx('Text Size')}
                  value={tpl.fontScale}
                  onChange={(fontScale) => patchSiteTemplate({ fontScale })}
                  options={[
                    { id: 'normal', label: ar ? 'قياسي' : tx('Normal') },
                    { id: 'large', label: ar ? 'مريح' : tx('Large') },
                  ]}
                />
              </div>

              {/* 7. Smart Modules */}
              <section className="space-y-2.5 pt-2 border-t border-border">
                <div className="text-xs font-bold text-muted-foreground">
                  {ar ? '6. مزايا القالب التفاعلية' : tx('6. Interactive Modules')}
                </div>
                <ToggleRow
                  label={ar ? 'شريط التصنيفات السريع' : tx('Quick Category Bar')}
                  checked={tpl.showQuickCategoryBar}
                  onChange={(v) => patchSiteTemplate({ showQuickCategoryBar: v })}
                />
                <ToggleRow
                  label={ar ? 'المعاينة السريعة للمنتجات' : tx('Product Quick View')}
                  checked={tpl.showQuickView}
                  onChange={(v) => patchSiteTemplate({ showQuickView: v })}
                />
                <ToggleRow
                  label={ar ? 'شريط الثقة والمزايا' : tx('Trust & Delivery Strip')}
                  checked={tpl.showTrustStrip}
                  onChange={(v) => patchSiteTemplate({ showTrustStrip: v })}
                />
                <ToggleRow
                  label={ar ? 'شريط تقدم التصفح الذهبي' : tx('Gold Scroll Progress')}
                  checked={tpl.enableScrollProgress}
                  onChange={(v) => patchSiteTemplate({ enableScrollProgress: v })}
                />
              </section>
            </div>

            {/* Footer Actions */}
            <div className="sticky bottom-0 border-t border-border bg-surface/95 p-4 flex items-center justify-between gap-2 backdrop-blur-md">
              <button
                type="button"
                onClick={() => resetSiteTemplate()}
                className="inline-flex items-center gap-1.5 rounded-brand-sm border border-border px-3 py-2 text-xs font-medium hover:border-gold transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {ar ? 'الافتراضي' : tx('Reset')}
              </button>
              <Link
                to="/admin/website"
                onClick={() => setOpen(false)}
                className="btn-gold !min-h-9 !px-3.5 !py-1.5 !text-xs"
              >
                {ar ? 'محرر القالب الكامل' : tx('Full Template Studio')}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

function SegmentedGroup<T extends string>({
  title,
  value,
  onChange,
  options,
}: {
  title: string;
  value: T;
  onChange: (next: T) => void;
  options: Array<{ id: T; label: string }>;
}) {
  return (
    <section className="space-y-2">
      <div className="text-xs font-bold text-muted-foreground">{title}</div>
      <div
        className="grid gap-1 rounded-brand-md border border-border bg-background/70 p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`rounded-brand-sm py-1.5 px-2 text-xs font-semibold transition whitespace-nowrap ${
                active
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-xs font-medium">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors"
        style={{
          background: checked ? 'hsl(var(--gold))' : 'hsl(var(--border))',
        }}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
          style={{ insetInlineStart: checked ? '18px' : '2px' }}
        />
      </button>
    </div>
  );
}
