import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Box, Flame, Image as ImageIcon, Minus, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { getProduct } from '@/data/products';
import { availableUnits, bestPrice, UNIT_LABELS, type PriceUnit } from '@/data/pricing';
import { DISC_COUNT, PRODUCT_PATH, productImages, thumbUrl } from '@/data/alNakhlaProduct';
import { COCONUT_ORIGINAL_LIST } from '@/data/coconutOriginalGallery';
import { NkPicture } from '@/components/alnakhla/NkPicture';
import { useCart } from '@/contexts/CartContext';
import { HomeSection, HomeHeading } from './HomeSection';
import { HomeImg } from './HomeImg';
import { INCENSE_GALLERY_FILES, PRODUCT_IMAGES } from './homeImages';

const CoconutHero3D = lazy(() => import('@/features/three/CoconutHero3D'));

function canCreateWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).has('noWebGL')) return false;
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** The four retail lines, with short shop names (the catalogue keeps the long ones). */
const LINES = [
  { slug: 'incense', to: PRODUCT_PATH, ar: 'فحم البخور', en: 'Incense charcoal', noteAr: '80 قرصاً · سريع الاشتعال وبلا رائحة', noteEn: '80 discs · lights in seconds, odour-free' },
  { slug: 'coconut', to: '/products/coconut', ar: 'فحم النخلة الأصلي 1 كجم', en: 'Original Coconut 1 kg', noteAr: '100% من قشر جوز الهند لجميع الأغراض', noteEn: '100% coconut shell for all purposes' },
  { slug: 'hookah', to: '/products/hookah', ar: 'فحم المعسل والشيشة', en: 'Hookah charcoal', noteAr: 'مكعبات متماسكة تحافظ على النكهة الأصلية', noteEn: 'Dense cubes, preserves pure flavor' },
  { slug: 'bbq', to: '/products/bbq', ar: 'فحم الشواء والرحلات', en: 'BBQ charcoal', noteAr: 'حرارة متساوية وثابتة دون لهب مفاجئ', noteEn: 'Steady even heat, no flare-ups' },
] as const;

const FEATURED_INCENSE_IMAGES = productImages.filter((img) =>
  (INCENSE_GALLERY_FILES as readonly string[]).includes(img.file),
);

type CardOrderState = { unit: PriceUnit; qty: number };

function initialOrderSelection(slug: string): CardOrderState {
  const units = availableUnits(slug);
  return { unit: units[0] ?? 'kg', qty: 1 };
}

/**
 * 2 · Shop (B2C):
 * - Flagship Original Al Nakhla 1kg 100% Natural Coconut Charcoal (Luxury 3D + 7-poster gallery)
 * - Flagship Al Nakhla Incense Charcoal (80 discs) gallery
 * - Four retail lines with inline weight/unit & quantity selectors
 */
export function HomeShop() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const lang = ar ? 'ar' : 'en';
  const { add, setOpen } = useCart();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [activeCoconutIdx, setActiveCoconutIdx] = useState(0);
  const [webglReady] = useState(() => canCreateWebGL());
  const [coconutViewMode, setCoconutViewMode] = useState<'3d' | '2d'>(() =>
    canCreateWebGL() ? '3d' : '2d',
  );
  const [selections, setSelections] = useState<Record<string, CardOrderState>>(() => ({
    incense: initialOrderSelection('incense'),
    coconut: initialOrderSelection('coconut'),
    hookah: initialOrderSelection('hookah'),
    bbq: initialOrderSelection('bbq'),
  }));

  const getSelection = (slug: string): CardOrderState =>
    selections[slug] ?? initialOrderSelection(slug);

  const setUnit = (slug: string, unit: PriceUnit) => {
    setSelections((prev) => ({
      ...prev,
      [slug]: { unit, qty: prev[slug]?.qty ?? 1 },
    }));
  };

  const setQty = (slug: string, nextQty: number) => {
    setSelections((prev) => {
      const cur = prev[slug] ?? initialOrderSelection(slug);
      return {
        ...prev,
        [slug]: { ...cur, qty: Math.max(1, Math.min(500, nextQty)) },
      };
    });
  };

  const activePhoto = FEATURED_INCENSE_IMAGES[activePhotoIdx] ?? FEATURED_INCENSE_IMAGES[0];
  const activeCoconut = COCONUT_ORIGINAL_LIST[activeCoconutIdx] ?? COCONUT_ORIGINAL_LIST[0];

  const incenseProduct = getProduct('incense');
  const coconutProduct = getProduct('coconut');
  const coconutSel = getSelection('coconut');
  const coconutUnitPrice = bestPrice('coconut', coconutSel.qty, coconutSel.unit);
  const incenseSel = getSelection('incense');
  const incenseUnitPrice = bestPrice('incense', incenseSel.qty, incenseSel.unit);

  return (
    <HomeSection id="shop" labelledBy="shop-title">
      <HomeHeading
        id="shop-title"
        eyebrow={ar ? 'المتجر · صور المنتجات الأصلية' : 'Shop · Authentic Product Showcases'}
        title={ar ? 'فحم النخلة الأصلي ومنتجاتنا' : 'Original Al Nakhla & Our Range'}
        lead={
          ar
            ? 'تصفّح معرض عبوة فحم النخلة للبخور (80 قرصاً) والنموذج الثلاثي الأبعاد الفاخر لعبوة فحم النخلة الأصلي 1 كجم من قشر جوز الهند الطبيعي 100%.'
            : 'Explore our Al Nakhla Quick-Light Incense Coal (80 discs) and the interactive 3D showcase for Original 1 kg 100% Natural Coconut Charcoal.'
        }
        action={<Link to="/products" className="btn-ghost-gold self-start lg:self-auto">{ar ? 'كل المنتجات' : 'All products'}</Link>}
      />

      {/* Showcase 1: Original Al Nakhla 1kg 100% Coconut Charcoal (Luxury 3D Model + 7 Posters) */}
      {activeCoconut && (
        <div className="mb-10 overflow-hidden rounded-brand-lg border border-gold/35 bg-surface shadow-soft">
          <div className="grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-8">
            <div className="lg:col-span-5">
              {/* 3D / 2D Showcase Mode Switcher */}
              {webglReady && (
                <div className="mx-auto mb-2.5 flex max-w-[440px] items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wide text-gold-ink">
                    {coconutViewMode === '3d'
                      ? ar
                        ? 'عرض ثلاثي الأبعاد تفاعلي · 360°'
                        : 'Interactive 3D Studio · 360°'
                      : ar
                        ? 'عرض الصورة الأصلية'
                        : 'Original Poster View'}
                  </span>
                  <div
                    role="group"
                    aria-label={ar ? 'تبديل العرض ثلاثي الأبعاد والصورة' : 'Switch between 3D model and poster'}
                    className="inline-flex rounded-brand-sm border border-gold/35 bg-background p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setCoconutViewMode('3d')}
                      aria-pressed={coconutViewMode === '3d'}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold transition ${
                        coconutViewMode === '3d'
                          ? 'bg-gold text-[#0B120F]'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Box className="h-3.5 w-3.5" aria-hidden />
                      <span>{ar ? 'نموذج 3D' : '3D Model'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoconutViewMode('2d')}
                      aria-pressed={coconutViewMode === '2d'}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold transition ${
                        coconutViewMode === '2d'
                          ? 'bg-gold text-[#0B120F]'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden />
                      <span>{ar ? 'الصورة' : 'Poster'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="relative mx-auto aspect-[3/4] max-w-[440px] overflow-hidden rounded-brand-md border border-gold/40 bg-[#0B120F] shadow-card">
                {coconutViewMode === '3d' && webglReady ? (
                  <Suspense
                    fallback={
                      <img
                        src={activeCoconut.src}
                        alt={ar ? activeCoconut.labelAr : activeCoconut.labelEn}
                        className="h-full w-full object-contain bg-[#0d0b09]"
                      />
                    }
                  >
                    <CoconutHero3D
                      posterSrc={activeCoconut.src}
                      posterLabel={ar ? activeCoconut.labelAr : activeCoconut.labelEn}
                      isAr={ar}
                    />
                  </Suspense>
                ) : (
                  <img
                    src={activeCoconut.src}
                    alt={ar ? activeCoconut.labelAr : activeCoconut.labelEn}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full bg-[#0d0b09] object-contain"
                  />
                )}
              </div>

              <div
                className="mx-auto mt-3 grid max-w-[440px] grid-cols-7 gap-1.5"
                role="tablist"
                aria-label={ar ? 'معرض صور فحم النخلة الأصلي 1 كجم' : 'Original Al Nakhla 1kg gallery'}
              >
                {COCONUT_ORIGINAL_LIST.map((poster, idx) => {
                  const selected = idx === activeCoconutIdx;
                  return (
                    <button
                      key={poster.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={ar ? poster.labelAr : poster.labelEn}
                      onClick={() => setActiveCoconutIdx(idx)}
                      className={`relative aspect-[3/4] overflow-hidden rounded-brand-sm border-2 bg-[#0d0b09] transition ${
                        selected ? 'border-gold ring-2 ring-gold/30' : 'border-border/70 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={poster.src}
                        alt={ar ? poster.labelAr : poster.labelEn}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col lg:col-span-7">
              <span className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
                <Sparkles className="h-4 w-4" aria-hidden />
                {ar ? 'علامة مسجلة · فحم طبيعي 100% من قشر جوز الهند' : 'Registered Mark · 100% Natural Coconut Shell'}
              </span>
              <h3 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
                {ar ? 'فحم النخلة الأصلي — لجميع الأغراض (1 كجم)' : 'Original Al Nakhla Charcoal — All Purposes (1 kg)'}
              </h3>
              <p className="mt-2 text-base font-semibold text-gold-ink">
                {ar ? activeCoconut.labelAr : activeCoconut.labelEn}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {ar ? activeCoconut.descAr : activeCoconut.descEn}
              </p>

              {/* Quick use-case selector pills tied to the 7 posters */}
              <div className="mt-5 flex flex-wrap gap-2">
                {COCONUT_ORIGINAL_LIST.map((poster, idx) => {
                  const selected = idx === activeCoconutIdx;
                  return (
                    <button
                      key={poster.id}
                      type="button"
                      onClick={() => setActiveCoconutIdx(idx)}
                      className={`rounded-brand-sm border px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'border-gold bg-gold/15 text-foreground'
                          : 'border-border bg-background text-muted-foreground hover:border-gold/50 hover:text-foreground'
                      }`}
                    >
                      {ar ? poster.labelAr : poster.labelEn}
                    </button>
                  );
                })}
              </div>

              <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-border/70 py-4 text-center">
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الوزن الصافي' : 'Net Weight'}</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums text-foreground">{ar ? '1 كجم' : '1 kg'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الخامة' : 'Material'}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? '100% جوز هند' : '100% Coconut'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الاستخدام' : 'Usage'}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? 'جميع الأغراض' : 'All-Purpose'}</dd>
                </div>
              </dl>

              {/* Direct unit + quantity selector for Original Al Nakhla Coconut */}
              {coconutProduct && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-brand-md border border-border/80 bg-background/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={ar ? 'اختيار الوزن والعبوة' : 'Select pack unit'}>
                    {availableUnits('coconut').map((u) => {
                      const active = coconutSel.unit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setUnit('coconut', u)}
                          aria-pressed={active}
                          className={`rounded-brand-sm border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-gold bg-gold text-[#0B120F]'
                              : 'border-border bg-card text-muted-foreground hover:border-gold/50 hover:text-foreground'
                          }`}
                        >
                          {ar ? UNIT_LABELS[u].ar : UNIT_LABELS[u].en}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-brand-sm border border-border bg-card">
                      <button
                        type="button"
                        onClick={() => setQty('coconut', coconutSel.qty - 1)}
                        aria-label={ar ? 'إنقاص الكمية' : 'Decrease quantity'}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums">{coconutSel.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty('coconut', coconutSel.qty + 1)}
                        aria-label={ar ? 'زيادة الكمية' : 'Increase quantity'}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <div className="text-end">
                      <span className="text-lg font-bold tabular-nums text-gold-ink">
                        {(coconutUnitPrice * coconutSel.qty).toLocaleString(ar ? 'ar-SA' : 'en-US')}
                      </span>{' '}
                      <span className="text-xs text-muted-foreground">{ar ? 'ر.س' : 'SAR'}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {coconutProduct && (
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => {
                      add({
                        slug: coconutProduct.slug,
                        nameAr: 'فحم النخلة الأصلي — جوز الهند',
                        nameEn: 'Original Al Nakhla — Coconut',
                        image: coconutProduct.image,
                        unit: coconutSel.unit,
                        qty: coconutSel.qty,
                      });
                      setOpen(true);
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {ar
                      ? `أضف للسلة (${coconutSel.qty} ${UNIT_LABELS[coconutSel.unit].ar})`
                      : `Add to cart (${coconutSel.qty} ${UNIT_LABELS[coconutSel.unit].en})`}
                  </button>
                )}
                <Link to="/products/coconut" className="btn-ghost-gold">
                  {ar ? 'تفاصيل المنتج والصور' : 'Product details & photos'}
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Showcase 2: Flagship Al Nakhla Incense Charcoal (80 Discs) */}
      {activePhoto && (
        <div className="mb-12 overflow-hidden rounded-brand-lg border border-gold/30 bg-surface shadow-soft">
          <div className="grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-8">
            <div className="lg:col-span-6">
              <div className="relative aspect-square overflow-hidden rounded-brand-md border border-border/60 bg-surface-3">
                <NkPicture
                  file={activePhoto.file}
                  alt={activePhoto.alt[lang]}
                  sizes="(min-width: 1024px) 520px, 100vw"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-3 grid grid-cols-5 gap-2" role="tablist" aria-label={ar ? 'معرض صور فحم النخلة للبخور' : 'Al Nakhla incense charcoal gallery'}>
                {FEATURED_INCENSE_IMAGES.map((img, idx) => {
                  const selected = idx === activePhotoIdx;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={img.label[lang]}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`relative aspect-square overflow-hidden rounded-brand-sm border-2 transition ${
                        selected ? 'border-gold ring-2 ring-gold/30' : 'border-border/70 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={thumbUrl(img.file)}
                        alt={img.label[lang]}
                        width={160}
                        height={160}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col lg:col-span-6">
              <span className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
                <Flame className="h-4 w-4" aria-hidden />
                {ar ? `علامة مسجلة · ${DISC_COUNT} قرصاً` : `Registered Trademark · ${DISC_COUNT} Discs`}
              </span>
              <h3 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
                {ar ? 'فحم النخلة للبخور سريع الاشتعال' : 'Al Nakhla Quick-Light Incense Charcoal'}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {ar
                  ? 'أقراص فحم بخور عالية الجودة بعبوة أصلية تحمل العلامة المسجلة «فحم النخلة». اشتعال سريع في ثوانٍ، ثبات حرارة متوازن، ويحافظ على رائحة العود والبخور الحقيقية دون دخان كثيف.'
                  : 'High-grade quick-light incense charcoal discs in the original registered Al Nakhla pack. Ignites in seconds with steady heat that preserves pure oud and bukhoor fragrance.'}
              </p>

              <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-border/70 py-4 text-center">
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'العدد' : 'Count'}</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums text-foreground">
                    {ar ? `${DISC_COUNT} قرصاً` : `${DISC_COUNT} discs`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الاشتعال' : 'Ignition'}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? 'فوري' : 'Instant'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الاستخدام' : 'Ideal for'}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? 'العود والبخور' : 'Oud & Incense'}</dd>
                </div>
              </dl>

              {/* Direct unit + quantity selector for Incense Charcoal */}
              {incenseProduct && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-brand-md border border-border/80 bg-background/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={ar ? 'اختيار الوحدة' : 'Select pack unit'}>
                    {availableUnits('incense').map((u) => {
                      const active = incenseSel.unit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setUnit('incense', u)}
                          aria-pressed={active}
                          className={`rounded-brand-sm border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-gold bg-gold text-[#0B120F]'
                              : 'border-border bg-card text-muted-foreground hover:border-gold/50 hover:text-foreground'
                          }`}
                        >
                          {ar ? UNIT_LABELS[u].ar : UNIT_LABELS[u].en}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-brand-sm border border-border bg-card">
                      <button
                        type="button"
                        onClick={() => setQty('incense', incenseSel.qty - 1)}
                        aria-label={ar ? 'إنقاص الكمية' : 'Decrease quantity'}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums">{incenseSel.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty('incense', incenseSel.qty + 1)}
                        aria-label={ar ? 'زيادة الكمية' : 'Increase quantity'}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <div className="text-end">
                      <span className="text-lg font-bold tabular-nums text-gold-ink">
                        {(incenseUnitPrice * incenseSel.qty).toLocaleString(ar ? 'ar-SA' : 'en-US')}
                      </span>{' '}
                      <span className="text-xs text-muted-foreground">{ar ? 'ر.س' : 'SAR'}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {incenseProduct && (
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => {
                      add({
                        slug: incenseProduct.slug,
                        nameAr: 'فحم النخلة للبخور',
                        nameEn: 'Al Nakhla Incense Charcoal',
                        image: incenseProduct.image,
                        unit: incenseSel.unit,
                        qty: incenseSel.qty,
                      });
                      setOpen(true);
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {ar
                      ? `أضف للسلة (${incenseSel.qty} ${UNIT_LABELS[incenseSel.unit].ar})`
                      : `Add to cart (${incenseSel.qty} ${UNIT_LABELS[incenseSel.unit].en})`}
                  </button>
                )}
                <Link to={PRODUCT_PATH} className="btn-ghost-gold">
                  {ar ? 'صفحة فحم البخور الكاملة' : 'Full Incense Coal Page'}
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Four Retail Lines with inline weight/unit & quantity selectors */}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {LINES.map((line) => {
          const p = getProduct(line.slug);
          const units = availableUnits(line.slug);
          if (!p || units.length === 0) return null;
          const sel = getSelection(line.slug);
          const unitPrice = bestPrice(line.slug, sel.qty, sel.unit);
          const lineSubtotal = unitPrice * sel.qty;
          return (
            <li key={line.slug} className="group flex flex-col overflow-hidden rounded-brand-lg border border-border bg-card transition-shadow hover:shadow-card">
              <Link to={line.to} aria-label={ar ? line.ar : line.en}>
                <HomeImg
                  image={PRODUCT_IMAGES[line.slug]}
                  alt={ar ? line.ar : line.en}
                  sizes="(min-width: 1280px) 296px, (min-width: 1024px) 23vw, 48vw"
                  className="aspect-[3/4]"
                  imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <h3 className="!font-body text-base font-bold !leading-snug sm:text-lg">
                    <Link to={line.to} className="hover:text-gold-ink">{ar ? line.ar : line.en}</Link>
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{ar ? line.noteAr : line.noteEn}</p>
                </div>

                {/* Inline Weight / Unit Selector */}
                <div className="mt-auto pt-2">
                  <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: `repeat(${units.length}, minmax(0, 1fr))` }}
                    role="group"
                    aria-label={ar ? `اختيار وحدة ${line.ar}` : `Select unit for ${line.en}`}
                  >
                    {units.map((u) => {
                      const active = sel.unit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setUnit(line.slug, u)}
                          aria-pressed={active}
                          className={`rounded-brand-sm border py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-gold bg-gold/15 text-foreground'
                              : 'border-border bg-background text-muted-foreground hover:border-gold/50 hover:text-foreground'
                          }`}
                        >
                          {ar ? UNIT_LABELS[u].ar : UNIT_LABELS[u].en}
                        </button>
                      );
                    })}
                  </div>

                  {/* Price + Quantity Stepper row */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <p className="leading-tight">
                      <span className="text-lg font-bold tabular-nums text-gold-ink">
                        {lineSubtotal.toLocaleString(ar ? 'ar-SA' : 'en-US')}
                      </span>{' '}
                      <span className="text-[11px] text-muted-foreground">
                        {ar ? 'ر.س' : 'SAR'}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {unitPrice.toLocaleString(ar ? 'ar-SA' : 'en-US')}{' '}
                        {ar ? `ر.س / ${UNIT_LABELS[sel.unit].ar}` : `SAR / ${UNIT_LABELS[sel.unit].en}`}
                      </span>
                    </p>

                    <div className="inline-flex items-center rounded-brand-sm border border-border bg-background">
                      <button
                        type="button"
                        onClick={() => setQty(line.slug, sel.qty - 1)}
                        aria-label={ar ? 'إنقاص الكمية' : 'Decrease quantity'}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-7 text-center text-xs font-bold tabular-nums">{sel.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(line.slug, sel.qty + 1)}
                        aria-label={ar ? 'زيادة الكمية' : 'Increase quantity'}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-gold mt-3 !min-h-11 w-full !px-3 !py-2 text-sm"
                    onClick={() => {
                      add({
                        slug: p.slug,
                        nameAr: line.ar,
                        nameEn: line.en,
                        image: p.image,
                        unit: sel.unit,
                        qty: sel.qty,
                      });
                      setOpen(true);
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {ar
                      ? `أضف للسلة (${sel.qty} ${UNIT_LABELS[sel.unit].ar})`
                      : `Add (${sel.qty} ${UNIT_LABELS[sel.unit].en})`}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-muted-foreground">
        {ar ? 'الأسعار قبل ضريبة القيمة المضافة 15%.' : 'Prices exclude 15% VAT.'}
      </p>
    </HomeSection>
  );
}
