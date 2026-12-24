import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CheckCircle2, Eye, Flame, Minus, Plus, ShoppingBag, Sparkles, X } from 'lucide-react';
import { getProduct } from '@/data/products';
import { availableUnits, bestPrice, UNIT_LABELS, type PriceUnit } from '@/data/pricing';
import { DISC_COUNT, imgUrl, PRODUCT_PATH, productImages, thumbUrl } from '@/data/alNakhlaProduct';
import { COCONUT_ORIGINAL_LIST } from '@/data/coconutOriginalGallery';
import { useCart } from '@/contexts/CartContext';
import { ZoomableImage } from '@/components/ZoomableImage';
import { useSiteTemplate } from '@/lib/siteTemplate';
import { HomeSection, HomeHeading } from './HomeSection';
import { INCENSE_GALLERY_FILES, PRODUCT_IMAGES } from './homeImages';
import { numberLocale, tx } from '@/i18n/tx';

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
type ShowcaseTab = 'incense' | 'coconut';

function initialOrderSelection(slug: string): CardOrderState {
  const units = availableUnits(slug);
  return { unit: units[0] ?? 'kg', qty: 1 };
}

/**
 * 2 · Shop (B2C):
 * - Unified Tabbed Flagship Showcase (Incense 80 Discs | Original Coconut 1 kg)
 *   keeping both galleries interactive without stacking giant cards or repeating Hero images
 * - Four retail lines with unique square studio photography, inline selectors, and Quick View modal
 */
export function HomeShop() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const lang = ar ? 'ar' : 'en';
  const { add, setOpen } = useCart();
  const tpl = useSiteTemplate();
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('incense');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [activeCoconutIdx, setActiveCoconutIdx] = useState(0);
  const [quickViewSlug, setQuickViewSlug] = useState<string | null>(null);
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

  const cardSurfaceClass =
    tpl.cardStyle === 'bordered'
      ? 'border-2 border-gold/40 bg-surface transition-colors hover:border-gold'
      : tpl.cardStyle === 'minimal'
        ? 'border border-transparent bg-surface-2/65 transition-colors hover:bg-surface'
        : 'border border-border bg-card shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card';

  const quickViewLine = quickViewSlug ? LINES.find((l) => l.slug === quickViewSlug) ?? null : null;
  const quickViewProduct = quickViewLine ? getProduct(quickViewLine.slug) : null;
  const quickViewUnits = quickViewLine ? availableUnits(quickViewLine.slug) : [];
  const quickViewSel = quickViewLine ? getSelection(quickViewLine.slug) : null;
  const quickViewUnitPrice =
    quickViewLine && quickViewSel ? bestPrice(quickViewLine.slug, quickViewSel.qty, quickViewSel.unit) : 0;

  return (
    <HomeSection id="shop" labelledBy="shop-title">
      <HomeHeading
        id="shop-title"
        eyebrow={ar ? 'المتجر · صور المنتجات الأصلية' : tx('Shop · Authentic Product Showcases')}
        title={ar ? 'فحم النخلة الأصلي ومنتجاتنا' : tx('Original Al Nakhla & Our Range')}
        lead={
          ar
            ? 'اختر بين معرض عبوة فحم النخلة للبخور (80 قرصاً) ومعرض فحم النخلة الأصلي 1 كجم من قشر جوز الهند الطبيعي 100%.'
            : tx('Switch between our Al Nakhla Quick-Light Incense Coal (80 discs) and Original 1 kg 100% Natural Coconut Charcoal galleries.')
        }
        action={<Link to="/products" className="btn-ghost-gold self-start lg:self-auto">{ar ? 'كل المنتجات' : tx('All products')}</Link>}
      />

      {/* Unified Tabbed Flagship Showcase */}
      <div className="mb-12 overflow-hidden rounded-brand-lg border border-gold/35 bg-surface shadow-soft">
        <div
          className="flex flex-wrap items-center gap-2 border-b border-border/70 bg-surface-2/60 p-3 sm:px-6"
          role="tablist"
          aria-label={ar ? 'اختيار المعرض المميز' : tx('Select flagship product showcase')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={showcaseTab === 'incense'}
            onClick={() => setShowcaseTab('incense')}
            className={`inline-flex items-center gap-2 rounded-brand-sm border px-4 py-2 text-xs font-bold transition sm:text-sm ${
              showcaseTab === 'incense'
                ? 'border-gold bg-gold text-obsidian shadow-sm'
                : 'border-border bg-card text-muted-foreground hover:border-gold/50 hover:text-foreground'
            }`}
          >
            <Flame className="h-4 w-4" aria-hidden />
            {ar ? `فحم البخور · ${DISC_COUNT} قرصاً` : tx`Incense Coal · ${DISC_COUNT} Discs`}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={showcaseTab === 'coconut'}
            onClick={() => setShowcaseTab('coconut')}
            className={`inline-flex items-center gap-2 rounded-brand-sm border px-4 py-2 text-xs font-bold transition sm:text-sm ${
              showcaseTab === 'coconut'
                ? 'border-gold bg-gold text-obsidian shadow-sm'
                : 'border-border bg-card text-muted-foreground hover:border-gold/50 hover:text-foreground'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            {ar ? 'جوز الهند الأصلي · 1 كجم' : tx('Original Coconut · 1 kg')}
          </button>
        </div>

        {/* Tab 1: Incense Charcoal (80 Discs) */}
        {showcaseTab === 'incense' && activePhoto && (
          <div className="grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-8" role="tabpanel">
            <div className="lg:col-span-4">
              <div className="mx-auto max-w-[320px]">
                <ZoomableImage
                  src={imgUrl(activePhoto.file, 800, 'webp')}
                  alt={tx(activePhoto.alt[lang])}
                  caption={tx(activePhoto.label[lang])}
                  gallery={FEATURED_INCENSE_IMAGES.map((img) => ({
                    src: imgUrl(img.file, 800, 'webp'),
                    alt: tx(img.alt[lang]),
                    caption: tx(img.label[lang]),
                  }))}
                  galleryIndex={activePhotoIdx}
                  onGalleryIndexChange={setActivePhotoIdx}
                  isAr={ar}
                  className="aspect-square rounded-brand-md border border-border/70 bg-surface-2"
                  imgClassName="object-cover"
                />
                <div
                  className="mt-2.5 grid grid-cols-5 gap-1.5"
                  role="tablist"
                  aria-label={ar ? 'معرض صور فحم النخلة للبخور' : tx('Al Nakhla incense charcoal gallery')}
                >
                  {FEATURED_INCENSE_IMAGES.map((img, idx) => {
                    const selected = idx === activePhotoIdx;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-label={tx(img.label[lang])}
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`relative aspect-square overflow-hidden rounded-brand-sm border-2 bg-surface-2 transition ${
                          selected ? 'border-gold ring-2 ring-gold/30' : 'border-border/70 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={thumbUrl(img.file)}
                          alt={tx(img.label[lang])}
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
            </div>

            <div className="flex flex-col lg:col-span-8">
              <span className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
                <Flame className="h-4 w-4" aria-hidden />
                {ar ? `علامة مسجلة · ${DISC_COUNT} قرصاً` : tx`Registered Trademark · ${DISC_COUNT} Discs`}
              </span>
              <h3 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
                {ar ? 'فحم النخلة للبخور سريع الاشتعال' : tx('Al Nakhla Quick-Light Incense Charcoal')}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {ar
                  ? 'أقراص فحم بخور عالية الجودة بعبوة أصلية تحمل العلامة المسجلة «فحم النخلة». اشتعال سريع في ثوانٍ، ثبات حرارة متوازن، ويحافظ على رائحة العود والبخور الحقيقية دون دخان كثيف.'
                  : tx('High-grade quick-light incense charcoal discs in the original registered Al Nakhla pack. Ignites in seconds with steady heat that preserves pure oud and bukhoor fragrance.')}
              </p>

              <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-border/70 py-4 text-center">
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'العدد' : tx('Count')}</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums text-foreground">
                    {ar ? `${DISC_COUNT} قرصاً` : tx`${DISC_COUNT} discs`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الاشتعال' : tx('Ignition')}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? 'فوري' : tx('Instant')}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الاستخدام' : tx('Ideal for')}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? 'العود والبخور' : tx('Oud & Incense')}</dd>
                </div>
              </dl>

              {incenseProduct && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-brand-md border border-border/80 bg-background/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={ar ? 'اختيار الوحدة' : tx('Select pack unit')}>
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
                              ? 'border-gold bg-gold text-obsidian'
                              : 'border-border bg-card text-muted-foreground hover:border-gold/50 hover:text-foreground'
                          }`}
                        >
                          {ar ? UNIT_LABELS[u].ar : tx(UNIT_LABELS[u].en)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-brand-sm border border-border bg-card">
                      <button
                        type="button"
                        onClick={() => setQty('incense', incenseSel.qty - 1)}
                        aria-label={ar ? 'إنقاص الكمية' : tx('Decrease quantity')}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums">{incenseSel.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty('incense', incenseSel.qty + 1)}
                        aria-label={ar ? 'زيادة الكمية' : tx('Increase quantity')}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <div className="text-end">
                      <span className="text-lg font-bold tabular-nums text-gold-ink">
                        {(incenseUnitPrice * incenseSel.qty).toLocaleString(numberLocale())}
                      </span>{' '}
                      <span className="text-xs text-muted-foreground">{ar ? 'ر.س' : tx('SAR')}</span>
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
                      : tx`Add to cart (${incenseSel.qty} ${UNIT_LABELS[incenseSel.unit].en})`}
                  </button>
                )}
                <Link to={PRODUCT_PATH} className="btn-ghost-gold">
                  {ar ? 'صفحة فحم البخور الكاملة' : tx('Full Incense Coal Page')}
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Original Al Nakhla 1kg Coconut Charcoal (Optimized 7-Poster Gallery) */}
        {showcaseTab === 'coconut' && activeCoconut && (
          <div className="grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-8" role="tabpanel">
            <div className="lg:col-span-4">
              <div className="mx-auto max-w-[300px]">
                <ZoomableImage
                  src={activeCoconut.src}
                  alt={ar ? activeCoconut.labelAr : tx(activeCoconut.labelEn)}
                  caption={ar ? activeCoconut.labelAr : tx(activeCoconut.labelEn)}
                  gallery={COCONUT_ORIGINAL_LIST.map((p) => ({
                    src: p.highResSrc,
                    alt: ar ? p.labelAr : tx(p.labelEn),
                    caption: ar ? p.labelAr : tx(p.labelEn),
                  }))}
                  galleryIndex={activeCoconutIdx}
                  onGalleryIndexChange={setActiveCoconutIdx}
                  isAr={ar}
                  className="aspect-[4/5] rounded-brand-md border border-gold/35 bg-surface-2 shadow-card"
                  imgClassName="object-contain p-1.5"
                />

                <div
                  className="mt-2.5 grid grid-cols-7 gap-1"
                  role="tablist"
                  aria-label={ar ? 'معرض صور فحم النخلة الأصلي 1 كجم' : tx('Original Al Nakhla 1kg gallery')}
                >
                  {COCONUT_ORIGINAL_LIST.map((poster, idx) => {
                    const selected = idx === activeCoconutIdx;
                    return (
                      <button
                        key={poster.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-label={ar ? poster.labelAr : tx(poster.labelEn)}
                        onClick={() => setActiveCoconutIdx(idx)}
                        className={`relative aspect-[3/4] overflow-hidden rounded-brand-sm border-2 bg-surface-2 transition ${
                          selected ? 'border-gold ring-2 ring-gold/30' : 'border-border/70 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={poster.thumbSrc}
                          alt={ar ? poster.labelAr : tx(poster.labelEn)}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col lg:col-span-8">
              <span className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
                <Sparkles className="h-4 w-4" aria-hidden />
                {ar ? 'علامة مسجلة · فحم طبيعي 100% من قشر جوز الهند' : tx('Registered Mark · 100% Natural Coconut Shell')}
              </span>
              <h3 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
                {ar ? 'فحم النخلة الأصلي — لجميع الأغراض (1 كجم)' : tx('Original Al Nakhla Charcoal — All Purposes (1 kg)')}
              </h3>
              <p className="mt-2 text-base font-semibold text-gold-ink">
                {ar ? activeCoconut.labelAr : tx(activeCoconut.labelEn)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {ar ? activeCoconut.descAr : tx(activeCoconut.descEn)}
              </p>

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
                      {ar ? poster.labelAr : tx(poster.labelEn)}
                    </button>
                  );
                })}
              </div>

              <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-border/70 py-4 text-center">
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الوزن الصافي' : tx('Net Weight')}</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums text-foreground">{ar ? '1 كجم' : tx('1 kg')}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الخامة' : tx('Material')}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? '100% جوز هند' : tx('100% Coconut')}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{ar ? 'الاستخدام' : tx('Usage')}</dt>
                  <dd className="mt-1 text-lg font-bold text-foreground">{ar ? 'جميع الأغراض' : tx('All-Purpose')}</dd>
                </div>
              </dl>

              {coconutProduct && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-brand-md border border-border/80 bg-background/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={ar ? 'اختيار الوزن والعبوة' : tx('Select pack unit')}>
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
                              ? 'border-gold bg-gold text-obsidian'
                              : 'border-border bg-card text-muted-foreground hover:border-gold/50 hover:text-foreground'
                          }`}
                        >
                          {ar ? UNIT_LABELS[u].ar : tx(UNIT_LABELS[u].en)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-brand-sm border border-border bg-card">
                      <button
                        type="button"
                        onClick={() => setQty('coconut', coconutSel.qty - 1)}
                        aria-label={ar ? 'إنقاص الكمية' : tx('Decrease quantity')}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums">{coconutSel.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty('coconut', coconutSel.qty + 1)}
                        aria-label={ar ? 'زيادة الكمية' : tx('Increase quantity')}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <div className="text-end">
                      <span className="text-lg font-bold tabular-nums text-gold-ink">
                        {(coconutUnitPrice * coconutSel.qty).toLocaleString(numberLocale())}
                      </span>{' '}
                      <span className="text-xs text-muted-foreground">{ar ? 'ر.س' : tx('SAR')}</span>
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
                      : tx`Add to cart (${coconutSel.qty} ${UNIT_LABELS[coconutSel.unit].en})`}
                  </button>
                )}
                <Link to="/products/coconut" className="btn-ghost-gold">
                  {ar ? 'تفاصيل المنتج والصور' : tx('Product details & photos')}
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Four Retail Lines — unified square studio frames, zero duplicate images */}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {LINES.map((line) => {
          const p = getProduct(line.slug);
          const units = availableUnits(line.slug);
          if (!p || units.length === 0) return null;
          const sel = getSelection(line.slug);
          const unitPrice = bestPrice(line.slug, sel.qty, sel.unit);
          const lineSubtotal = unitPrice * sel.qty;
          return (
            <li
              key={line.slug}
              className={`group flex flex-col overflow-hidden rounded-brand-lg ${cardSurfaceClass}`}
            >
              <ZoomableImage
                src={PRODUCT_IMAGES[line.slug].src}
                alt={ar ? line.ar : tx(line.en)}
                caption={ar ? line.ar : tx(line.en)}
                isAr={ar}
                className="aspect-square w-full bg-surface-2"
                imgClassName="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="!font-body text-base font-bold !leading-snug sm:text-lg">
                      <Link to={line.to} className="hover:text-gold-ink">{ar ? line.ar : tx(line.en)}</Link>
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{ar ? line.noteAr : tx(line.noteEn)}</p>
                  </div>
                  {tpl.showQuickView && (
                    <button
                      type="button"
                      onClick={() => setQuickViewSlug(line.slug)}
                      title={ar ? 'معاينة سريعة' : tx('Quick view')}
                      aria-label={ar ? `معاينة سريعة لـ ${line.ar}` : tx`Quick view ${line.en}`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-brand-sm border border-border bg-background text-muted-foreground transition hover:border-gold hover:text-gold-ink"
                    >
                      <Eye className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>

                {/* Inline Weight / Unit Selector */}
                <div className="mt-auto pt-2">
                  <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: `repeat(${units.length}, minmax(0, 1fr))` }}
                    role="group"
                    aria-label={ar ? `اختيار وحدة ${line.ar}` : tx`Select unit for ${line.en}`}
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
                          {ar ? UNIT_LABELS[u].ar : tx(UNIT_LABELS[u].en)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Price + Quantity Stepper row */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <p className="leading-tight">
                      <span className="text-lg font-bold tabular-nums text-gold-ink">
                        {lineSubtotal.toLocaleString(numberLocale())}
                      </span>{' '}
                      <span className="text-[11px] text-muted-foreground">
                        {ar ? 'ر.س' : tx('SAR')}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {unitPrice.toLocaleString(numberLocale())}{' '}
                        {ar ? `ر.س / ${UNIT_LABELS[sel.unit].ar}` : tx`SAR / ${UNIT_LABELS[sel.unit].en}`}
                      </span>
                    </p>

                    <div className="inline-flex items-center rounded-brand-sm border border-border bg-background">
                      <button
                        type="button"
                        onClick={() => setQty(line.slug, sel.qty - 1)}
                        aria-label={ar ? 'إنقاص الكمية' : tx('Decrease quantity')}
                        className="grid h-8 w-8 place-items-center text-foreground hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="min-w-7 text-center text-xs font-bold tabular-nums">{sel.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(line.slug, sel.qty + 1)}
                        aria-label={ar ? 'زيادة الكمية' : tx('Increase quantity')}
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
                      : tx`Add (${sel.qty} ${UNIT_LABELS[sel.unit].en})`}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-muted-foreground">
        {ar ? 'الأسعار قبل ضريبة القيمة المضافة 15%.' : tx('Prices exclude 15% VAT.')}
      </p>

      {/* Modern Product Quick View Modal */}
      {quickViewLine && quickViewProduct && quickViewSel && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={ar ? `معاينة سريعة — ${quickViewLine.ar}` : tx`Quick view — ${quickViewLine.en}`}
          onClick={() => setQuickViewSlug(null)}
        >
          <div
            className="relative grid w-full max-w-2xl overflow-hidden rounded-brand-lg border border-gold/35 bg-card text-foreground shadow-2xl sm:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQuickViewSlug(null)}
              aria-label={ar ? 'إغلاق المعاينة' : tx('Close quick view')}
              className="absolute end-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-brand-sm border border-border bg-card/90 text-foreground transition hover:border-gold hover:text-gold-ink"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>

            <div className="flex items-center justify-center bg-surface-2 sm:col-span-5">
              <img
                src={PRODUCT_IMAGES[quickViewLine.slug].src}
                alt={ar ? quickViewLine.ar : tx(quickViewLine.en)}
                className="aspect-square h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between gap-4 p-5 sm:col-span-7 sm:p-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-ink">
                  {ar ? 'معاينة سريعة · فحم النخلة الأصلي' : tx('Quick View · Original Al Nakhla')}
                </p>
                <h3 className="mt-1 text-xl font-bold text-foreground">
                  {ar ? quickViewLine.ar : tx(quickViewLine.en)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {ar ? quickViewLine.noteAr : tx(quickViewLine.noteEn)}
                </p>

                <ul className="mt-3 space-y-1.5 text-xs text-foreground/85">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden />
                    {ar ? 'شحن سريع لجميع مناطق المملكة مع تتبع فوري' : tx('Fast KSA-wide delivery with live tracking')}
                  </li>
                </ul>

                <div className="mt-4">
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
                    {ar ? 'اختر الوحدة والكمية' : tx('Choose unit & quantity')}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {quickViewUnits.map((u) => {
                      const active = quickViewSel.unit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setUnit(quickViewLine.slug, u)}
                          className={`rounded-brand-sm border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-gold bg-gold text-obsidian'
                              : 'border-border bg-background text-muted-foreground hover:border-gold/50 hover:text-foreground'
                          }`}
                        >
                          {ar ? UNIT_LABELS[u].ar : tx(UNIT_LABELS[u].en)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-2xl font-bold tabular-nums text-gold-ink">
                      {(quickViewUnitPrice * quickViewSel.qty).toLocaleString(numberLocale())}
                    </span>{' '}
                    <span className="text-xs text-muted-foreground">{ar ? 'ر.س' : tx('SAR')}</span>
                  </div>
                  <div className="inline-flex items-center rounded-brand-sm border border-border bg-background">
                    <button
                      type="button"
                      onClick={() => setQty(quickViewLine.slug, quickViewSel.qty - 1)}
                      aria-label={ar ? 'إنقاص الكمية' : tx('Decrease quantity')}
                      className="grid h-9 w-9 place-items-center text-foreground hover:bg-muted"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold tabular-nums">{quickViewSel.qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty(quickViewLine.slug, quickViewSel.qty + 1)}
                      aria-label={ar ? 'زيادة الكمية' : tx('Increase quantity')}
                      className="grid h-9 w-9 place-items-center text-foreground hover:bg-muted"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn-gold flex-1"
                    onClick={() => {
                      add({
                        slug: quickViewProduct.slug,
                        nameAr: quickViewLine.ar,
                        nameEn: quickViewLine.en,
                        image: quickViewProduct.image,
                        unit: quickViewSel.unit,
                        qty: quickViewSel.qty,
                      });
                      setQuickViewSlug(null);
                      setOpen(true);
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {ar ? 'أضف للسلة الآن' : tx('Add to cart')}
                  </button>
                  <Link
                    to={quickViewLine.to}
                    onClick={() => setQuickViewSlug(null)}
                    className="btn-ghost-gold"
                  >
                    {ar ? 'التفاصيل' : tx('Full page')}
                    <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </HomeSection>
  );
}
