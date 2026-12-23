import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Flame, ShoppingBag, Sparkles } from 'lucide-react';
import { getProduct } from '@/data/products';
import { PRICING } from '@/data/pricing';
import { DISC_COUNT, PRODUCT_PATH, productImages, thumbUrl } from '@/data/alNakhlaProduct';
import { COCONUT_ORIGINAL_LIST } from '@/data/coconutOriginalGallery';
import { NkPicture } from '@/components/alnakhla/NkPicture';
import { useCart } from '@/contexts/CartContext';
import { HomeSection, HomeHeading } from './HomeSection';
import { HomeImg } from './HomeImg';
import { INCENSE_GALLERY_FILES, PRODUCT_IMAGES } from './homeImages';

/** The four retail lines, with short shop names (the catalogue keeps the long ones). */
const LINES = [
  { slug: 'incense', to: PRODUCT_PATH, ar: 'فحم البخور', en: 'Incense charcoal', noteAr: '80 قرصاً · سريع الاشتعال وبلا رائحة', noteEn: '80 discs · lights in seconds, odour-free' },
  { slug: 'coconut', to: '/products/coconut', ar: 'فحم النخلة الأصلي 1 كجم', en: 'Original Coconut 1 kg', noteAr: '100% من قشر جوز الهند لجميع الأغراض', noteEn: '100% coconut shell for all purposes' },
  { slug: 'hookah', to: '/products/hookah', ar: 'فحم المعسل والشيشة', en: 'Hookah charcoal', noteAr: 'مكعبات متماسكة تحافظ على النكهة الأصلية', noteEn: 'Dense cubes, preserves pure flavor' },
  { slug: 'bbq', to: '/products/bbq', ar: 'فحم الشواء والرحلات', en: 'BBQ charcoal', noteAr: 'حرارة متساوية وثابتة دون لهب مفاجئ', noteEn: 'Steady even heat, no flare-ups' },
] as const;

const UNIT_AR: Record<string, string> = { kg: 'كجم', carton: 'كرتون', ton: 'طن' };

const FEATURED_INCENSE_IMAGES = productImages.filter((img) =>
  (INCENSE_GALLERY_FILES as readonly string[]).includes(img.file),
);

/**
 * 2 · Shop (B2C):
 * - Flagship Al Nakhla Incense Charcoal (80 discs) gallery
 * - Flagship Original Al Nakhla 1kg 100% Natural Coconut Charcoal (7-poster gallery)
 * - Four retail lines with cart actions
 */
export function HomeShop() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const lang = ar ? 'ar' : 'en';
  const { add, setOpen } = useCart();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [activeCoconutIdx, setActiveCoconutIdx] = useState(0);

  const activePhoto = FEATURED_INCENSE_IMAGES[activePhotoIdx] ?? FEATURED_INCENSE_IMAGES[0];
  const activeCoconut = COCONUT_ORIGINAL_LIST[activeCoconutIdx] ?? COCONUT_ORIGINAL_LIST[0];

  const incenseProduct = getProduct('incense');
  const incenseTier = PRICING.incense?.[0];
  const coconutProduct = getProduct('coconut');
  const coconutTier = PRICING.coconut?.[0];

  return (
    <HomeSection id="shop" labelledBy="shop-title">
      <HomeHeading
        id="shop-title"
        eyebrow={ar ? 'المتجر · صور المنتجات الأصلية' : 'Shop · Authentic Product Showcases'}
        title={ar ? 'فحم النخلة الأصلي ومنتجاتنا' : 'Original Al Nakhla & Our Range'}
        lead={
          ar
            ? 'تصفّح معرض عبوة فحم النخلة للبخور (80 قرصاً) وعبوة فحم النخلة الأصلي 1 كجم من قشر جوز الهند الطبيعي 100% لجميع الأغراض.'
            : 'Explore our Al Nakhla Quick-Light Incense Coal (80 discs) and Original 1 kg 100% Natural Coconut Charcoal for all purposes.'
        }
        action={<Link to="/products" className="btn-ghost-gold self-start lg:self-auto">{ar ? 'كل المنتجات' : 'All products'}</Link>}
      />

      {/* Showcase 1: Original Al Nakhla 1kg 100% Coconut Charcoal (All 7 Attached Posters) */}
      {activeCoconut && (
        <div className="mb-10 overflow-hidden rounded-brand-lg border border-gold/35 bg-surface shadow-soft">
          <div className="grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-8">
            <div className="lg:col-span-5">
              <div className="relative mx-auto aspect-[3/4] max-w-[440px] overflow-hidden rounded-brand-md border border-border/60 bg-[#0d0b09]">
                <img
                  src={activeCoconut.src}
                  alt={ar ? activeCoconut.labelAr : activeCoconut.labelEn}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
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

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {coconutProduct && coconutTier && (
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => {
                      add({
                        slug: coconutProduct.slug,
                        nameAr: 'فحم النخلة الأصلي — 1 كجم جوز الهند',
                        nameEn: 'Original Al Nakhla — 1 kg Coconut',
                        image: coconutProduct.image,
                        unit: coconutTier.unit,
                      });
                      setOpen(true);
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {ar ? 'أضف للسلة' : 'Add to cart'}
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

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to={PRODUCT_PATH} className="btn-gold">
                  {ar ? 'صفحة فحم البخور الكاملة' : 'Full Incense Coal Page'}
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                </Link>
                {incenseProduct && incenseTier && (
                  <button
                    type="button"
                    className="btn-ghost-gold"
                    onClick={() => {
                      add({
                        slug: incenseProduct.slug,
                        nameAr: 'فحم النخلة للبخور',
                        nameEn: 'Al Nakhla Incense Charcoal',
                        image: incenseProduct.image,
                        unit: incenseTier.unit,
                      });
                      setOpen(true);
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden />
                    {ar ? 'أضف للسلة' : 'Add to cart'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Four Retail Lines */}
      <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {LINES.map((line) => {
          const p = getProduct(line.slug);
          const tier = PRICING[line.slug]?.[0];
          if (!p || !tier) return null;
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
              <div className="flex flex-1 flex-col gap-1 p-4">
                <h3 className="!font-body text-base font-bold !leading-snug sm:text-lg">
                  <Link to={line.to} className="hover:text-gold-ink">{ar ? line.ar : line.en}</Link>
                </h3>
                <p className="text-sm text-muted-foreground">{ar ? line.noteAr : line.noteEn}</p>
                <p className="mt-auto pt-3">
                  <span className="text-xl font-bold tabular-nums text-gold-ink">{tier.sar.toLocaleString(ar ? 'ar-SA' : 'en-US')}</span>{' '}
                  <span className="text-xs text-muted-foreground">{ar ? `ر.س / ${UNIT_AR[tier.unit]}` : `SAR / ${tier.unit}`}</span>
                </p>
                <button
                  type="button"
                  className="btn-gold mt-3 !min-h-11 w-full !px-3 !py-2 text-sm"
                  onClick={() => {
                    add({ slug: p.slug, nameAr: line.ar, nameEn: line.en, image: p.image, unit: tier.unit });
                    setOpen(true);
                  }}
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden />
                  {ar ? 'أضف للسلة' : 'Add to cart'}
                </button>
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
