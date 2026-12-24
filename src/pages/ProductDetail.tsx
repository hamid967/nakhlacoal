import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  Calculator,
  Check,
  Droplets,
  FileCheck2,
  Flame,
  Loader2,
  MessageCircle,
  Minus,
  Package,
  PackageCheck,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Timer,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { getProduct as getStaticProduct } from '@/data/products';
import {
  availableUnits,
  bestPrice,
  getVolumeDiscount,
  PRICING,
  UNIT_LABELS as PRICING_UNIT_LABELS,
  VAT_RATE,
  type PriceUnit,
} from '@/data/pricing';
import { brand, waLinkProps, WHATSAPP_NUMBER } from '@/lib/brand';
import { useCart, type CartUnit } from '@/contexts/CartContext';
import { toast } from 'sonner';
import ProductReviews from '@/components/ProductReviews';
import { ZoomableImage } from '@/components/ZoomableImage';
import { track } from '@/hooks/useTrack';

type Variant = {
  id: string;
  sku: string;
  label_ar: string;
  label_en: string;
  weight_kg: number | null;
  pack_size: number | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  is_active: boolean;
  sort_order: number;
};

type Image = {
  id: string;
  url: string;
  alt_ar: string | null;
  alt_en: string | null;
  position: number;
};

type Product = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  tagline_ar: string | null;
  tagline_en: string | null;
  story_ar: string | null;
  story_en: string | null;
  hero_image: string | null;
  base_price: number | null;
  currency: string;
  is_active: boolean;
  categories: { slug: string; name_ar: string; name_en: string } | null;
  product_variants: Variant[];
  product_images: Image[];
};

const UNIT_LABELS: Record<'kg' | 'carton' | 'ton', { ar: string; en: string }> = {
  kg: { ar: 'كجم', en: 'kg' },
  carton: { ar: 'كرتون', en: 'Carton' },
  ton: { ar: 'طن', en: 'Ton' },
};

function buildStaticProduct(slug: string): Product | null {
  const staticP = getStaticProduct(slug);
  if (!staticP) return null;
  const tiers = PRICING[slug] ?? [];
  const variants: Variant[] = tiers.map((tier, idx) => ({
    id: `${slug}-${tier.unit}-${tier.minQty}`,
    sku: `${slug.toUpperCase()}-${tier.unit.toUpperCase()}-${tier.minQty}`,
    label_ar: tier.minQty > 1 ? `${tier.minQty}+ ${UNIT_LABELS[tier.unit].ar}` : `1 ${UNIT_LABELS[tier.unit].ar}`,
    label_en: tier.minQty > 1 ? `${tier.minQty}+ ${UNIT_LABELS[tier.unit].en}` : `1 ${UNIT_LABELS[tier.unit].en}`,
    weight_kg: tier.unit === 'kg' ? tier.minQty : null,
    pack_size: tier.minQty,
    price: tier.sar,
    compare_at_price: null,
    stock: 100,
    is_active: true,
    sort_order: idx,
  }));
  return {
    id: staticP.slug,
    slug: staticP.slug,
    name_ar: staticP.nameAr,
    name_en: staticP.nameEn,
    tagline_ar: staticP.taglineAr,
    tagline_en: staticP.taglineEn,
    story_ar: staticP.descAr,
    story_en: staticP.descEn,
    hero_image: staticP.image,
    base_price: tiers[0]?.sar ?? null,
    currency: 'SAR',
    is_active: true,
    categories: { slug: staticP.category, name_ar: staticP.category, name_en: staticP.category },
    product_variants: variants,
    product_images: (staticP.gallery && staticP.gallery.length > 0 ? staticP.gallery : staticP.image ? [staticP.image] : []).map(
      (url, i) => ({ id: `${slug}-${i}`, url, alt_ar: staticP.nameAr, alt_en: staticP.nameEn, position: i }),
    ),
  };
}

const sel = (s: string): string => s;

const fmtSAR = new Intl.NumberFormat('en-SA', {
  style: 'currency',
  currency: 'SAR',
  maximumFractionDigits: 0,
});

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const { add, setOpen } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [calcUnit, setCalcUnit] = useState<PriceUnit>('carton');
  const [calcQty, setCalcQty] = useState(25);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowStickyBar(window.scrollY > 440);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!slug) return;
    const units = availableUnits(slug);
    const defaultUnit: PriceUnit = units.includes('carton') ? 'carton' : (units[0] ?? 'kg');
    setCalcUnit(defaultUnit);
    setCalcQty(defaultUnit === 'ton' ? 3 : defaultUnit === 'carton' ? 25 : 50);
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    const applyFallback = () => {
      const fallbackProduct = buildStaticProduct(slug);
      if (fallbackProduct) {
        setProduct(fallbackProduct);
        setSelectedVariantId(fallbackProduct.product_variants[0]?.id ?? null);
        setActiveImage(fallbackProduct.product_images[0]?.url ?? fallbackProduct.hero_image);
      } else {
        setNotFound(true);
        setProduct(null);
      }
    };

    if (!isSupabaseConfigured) {
      applyFallback();
      setLoading(false);
      return;
    }

    supabase
      .from('products')
      .select(
        sel(
          'id, slug, name_ar, name_en, tagline_ar, tagline_en, story_ar, story_en, hero_image, base_price, currency, is_active, categories(slug, name_ar, name_en), product_variants(id, sku, label_ar, label_en, weight_kg, pack_size, price, compare_at_price, stock, is_active, sort_order), product_images(id, url, alt_ar, alt_en, position)',
        ),
      )
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
      .returns<Product | null>()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) {
          applyFallback();
        } else {
          const p: Product = {
            ...data,
            product_variants: (data.product_variants ?? [])
              .filter((v) => v.is_active)
              .sort((a, b) => a.sort_order - b.sort_order),
            product_images: (data.product_images ?? []).sort((a, b) => a.position - b.position),
          };
          setProduct(p);
          setSelectedVariantId(p.product_variants[0]?.id ?? null);
          setActiveImage(p.product_images[0]?.url ?? p.hero_image);
          void track('product_view', { product_id: p.id, slug: p.slug });
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const variant = useMemo(
    () => product?.product_variants.find((v) => v.id === selectedVariantId) ?? null,
    [product, selectedVariantId],
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-4">
        <h1 className="font-editorial-bold text-3xl">{isAr ? 'المنتج غير متاح' : 'Product not found'}</h1>
        <Link to="/products" className="text-gold-hi hover:text-gold underline underline-offset-4 text-sm">
          {isAr ? 'العودة إلى الكتالوج' : 'Back to catalogue'}
        </Link>
      </div>
    );
  }

  const name = isAr ? product.name_ar : product.name_en;
  const tagline = isAr ? product.tagline_ar : product.tagline_en;
  const story = isAr ? product.story_ar : product.story_en;
  const catName = product.categories ? (isAr ? product.categories.name_ar : product.categories.name_en) : null;
  const price = variant?.price ?? product.base_price ?? null;
  const staticProduct = getStaticProduct(product.slug);
  const calcUnits = availableUnits(product.slug);
  const activeCalcUnit: PriceUnit = calcUnits.includes(calcUnit) ? calcUnit : (calcUnits[0] ?? 'carton');

  const calcBaseUnitPrice = bestPrice(product.slug, 1, activeCalcUnit);
  const calcTierUnitPrice = bestPrice(product.slug, calcQty, activeCalcUnit);
  const calcVolumeInfo =
    activeCalcUnit === 'carton' || activeCalcUnit === 'ton'
      ? getVolumeDiscount(activeCalcUnit, calcQty)
      : { rate: 0, labelAr: 'السعر القياسي', labelEn: 'Standard Rate', nextThreshold: 50, nextRate: null };
  const calcEffectiveUnitPrice = Math.round(calcTierUnitPrice * (1 - calcVolumeInfo.rate) * 100) / 100;
  const calcGrossSubtotal = calcBaseUnitPrice * calcQty;
  const calcNetSubtotal = Math.round(calcEffectiveUnitPrice * calcQty * 100) / 100;
  const calcSavings = Math.max(0, Math.round((calcGrossSubtotal - calcNetSubtotal) * 100) / 100);
  const calcSavingsPct = calcGrossSubtotal > 0 ? Math.round((calcSavings / calcGrossSubtotal) * 100) : 0;
  const calcVat = Math.round(calcNetSubtotal * VAT_RATE * 100) / 100;
  const calcGrandTotal = Math.round((calcNetSubtotal + calcVat) * 100) / 100;
  const calcPresets = activeCalcUnit === 'ton' ? [1, 3, 10, 20] : activeCalcUnit === 'carton' ? [1, 10, 25, 50, 100] : [1, 10, 25, 50];

  const handleAddSelectedVariant = () => {
    if (!variant || variant.stock <= 0) return;
    const skuLower = `${variant.sku} ${variant.id}`.toLowerCase();
    const inferredUnit: CartUnit = skuLower.includes('ton')
      ? 'ton'
      : skuLower.includes('carton')
        ? 'carton'
        : skuLower.includes('kg')
          ? 'kg'
          : (availableUnits(product.slug)[0] as PriceUnit | undefined) ?? 'kg';
    add({
      slug: product.slug,
      nameAr: product.name_ar,
      nameEn: product.name_en,
      image: activeImage ?? product.hero_image ?? undefined,
      unit: inferredUnit,
      qty,
    });
    setAdded(true);
    setOpen(true);
    toast.success(
      isAr
        ? `تمت إضافة ${product.name_ar} إلى السلة (${qty})`
        : `Added ${product.name_en} to cart (${qty})`,
    );
    setTimeout(() => setAdded(false), 1600);
  };

  const handleAddCalculatedQty = () => {
    add({
      slug: product.slug,
      nameAr: product.name_ar,
      nameEn: product.name_en,
      image: activeImage ?? product.hero_image ?? undefined,
      unit: activeCalcUnit,
      qty: calcQty,
    });
    setOpen(true);
    toast.success(
      isAr
        ? `تمت إضافة ${calcQty} ${PRICING_UNIT_LABELS[activeCalcUnit].ar} إلى السلة`
        : `Added ${calcQty} ${PRICING_UNIT_LABELS[activeCalcUnit].en} to cart`,
    );
  };

  const waMsg = isAr
    ? `مرحباً، أرغب بطلب: ${name}${variant ? ` — ${variant.label_ar}` : ''}`
    : `Hello, I'd like to order: ${name}${variant ? ` — ${variant.label_en}` : ''}`;

  return (
    <>
      <SEO
        title={`${name} — ${isAr ? 'فحم النخلة' : 'Palm Charcoal'}`}
        description={tagline ?? undefined}
        path={`/products/${product.slug}`}
      />

      <div dir={isAr ? 'rtl' : 'ltr'} className="bg-background">
        <div className="container py-12 lg:py-16">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-8 text-xs uppercase tracking-[0.24em] text-muted-foreground">
            <ol className="flex items-center gap-2 flex-wrap">
              <li>
                <Link to="/" className="hover:text-gold-hi">{isAr ? 'الرئيسية' : 'Home'}</Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link to="/products" className="hover:text-gold-hi">{isAr ? 'المنتجات' : 'Products'}</Link>
              </li>
              {catName ? (
                <>
                  <li aria-hidden>/</li>
                  <li>
                    <Link to={`/products?cat=${product.categories?.slug}`} className="hover:text-gold-hi">
                      {catName}
                    </Link>
                  </li>
                </>
              ) : null}
              <li aria-hidden>/</li>
              <li className="text-foreground">{name}</li>
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Compact Zoomable Gallery */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-[320px] sm:max-w-[350px]">
                {activeImage ? (
                  <ZoomableImage
                    src={activeImage}
                    alt={name}
                    caption={name}
                    gallery={product.product_images.map((img) => ({
                      src: img.url,
                      alt: (isAr ? img.alt_ar : img.alt_en) ?? name,
                      caption: (isAr ? img.alt_ar : img.alt_en) ?? name,
                    }))}
                    galleryIndex={Math.max(
                      0,
                      product.product_images.findIndex((img) => img.url === activeImage),
                    )}
                    onGalleryIndexChange={(idx) => {
                      const nextImg = product.product_images[idx];
                      if (nextImg) setActiveImage(nextImg.url);
                    }}
                    isAr={isAr}
                    priority
                    className={`rounded-2xl border border-border/60 ${
                      activeImage.includes('/images/products/coconut/') || activeImage.includes('/assets/aistudio/')
                        ? 'aspect-[4/5] bg-surface-2 p-2'
                        : /trademark-\d/i.test(activeImage)
                          ? 'aspect-square bg-ivory p-6'
                          : 'aspect-square bg-surface-2'
                    }`}
                    imgClassName={
                      /trademark-\d/i.test(activeImage) ||
                      activeImage.includes('/images/products/coconut/') ||
                      activeImage.includes('/assets/aistudio/')
                        ? 'object-contain'
                        : 'object-cover'
                    }
                  />
                ) : (
                  <div
                    aria-hidden
                    className="aspect-square rounded-2xl border border-border/60 bg-gradient-to-br from-dark via-dark-2 to-dark-3 flex items-center justify-center text-gold/25 font-editorial-bold text-7xl"
                  >
                    ★
                  </div>
                )}

                {product.product_images.length > 1 ? (
                  <ul role="list" className="mt-3 grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                    {product.product_images.map((img) => {
                      const thumbIsMark = /trademark-\d/i.test(img.url);
                      return (
                        <li key={img.id}>
                          <button
                            type="button"
                            onClick={() => setActiveImage(img.url)}
                            aria-label={(isAr ? img.alt_ar : img.alt_en) ?? name}
                            className={`aspect-square w-full overflow-hidden rounded-lg border transition-all ${
                              thumbIsMark ? 'bg-ivory p-1' : 'bg-surface-2'
                            } ${
                              activeImage === img.url ? 'border-gold ring-2 ring-gold/30' : 'border-border/60 hover:border-foreground/40'
                            }`}
                          >
                            <img
                              src={img.url}
                              alt=""
                              className={`w-full h-full ${thumbIsMark ? 'object-contain' : 'object-cover'}`}
                              loading="lazy"
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            </div>

            {/* Details */}
            <div className="lg:col-span-7">
              {catName ? (
                <p className="text-[10px] uppercase tracking-[0.32em] text-gold-ink mb-4">{catName}</p>
              ) : null}
              <h1 className="font-editorial-bold text-4xl lg:text-5xl text-foreground leading-tight">{name}</h1>
              {tagline ? (
                <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{tagline}</p>
              ) : null}

              {/* Quick Lab Specs Highlight Strip */}
              {staticProduct?.specs ? (
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { icon: Timer, label: isAr ? 'الاحتراق' : 'Burn', value: staticProduct.specs.burn },
                    { icon: Flame, label: isAr ? 'الحرارة' : 'Heat', value: staticProduct.specs.heat },
                    { icon: Sparkles, label: isAr ? 'الرماد' : 'Ash', value: staticProduct.specs.ash },
                    { icon: ShieldCheck, label: isAr ? 'الكربون' : 'Carbon', value: staticProduct.specs.carbon },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-xl border border-border/70 bg-card/70 px-3 py-2.5 flex items-center gap-2.5"
                      >
                        <Icon className="w-4 h-4 text-gold-hi shrink-0" aria-hidden />
                        <div className="min-w-0">
                          <div className="text-[10px] text-muted-foreground leading-tight">{item.label}</div>
                          <div className="text-xs font-bold text-foreground tabular-nums truncate" dir="ltr">
                            {item.value}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Price */}
              <div className="mt-8 flex items-baseline gap-3" dir="ltr">
                {price != null ? (
                  <span className="font-editorial-bold text-3xl text-gold-hi">
                    {fmtSAR.format(Number(price))}
                  </span>
                ) : (
                  <span className="text-muted-foreground italic">{isAr ? 'السعر عند الطلب' : 'Price on request'}</span>
                )}
                {variant?.compare_at_price ? (
                  <span className="text-sm text-muted-foreground line-through">
                    {fmtSAR.format(Number(variant.compare_at_price))}
                  </span>
                ) : null}
              </div>

              {/* Variants */}
              {product.product_variants.length > 0 ? (
                <div className="mt-8">
                  <label className="block text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-3">
                    {isAr ? 'الحجم / التعبئة' : 'Size / Pack'}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.product_variants.map((v) => {
                      const active = v.id === selectedVariantId;
                      const disabled = v.stock <= 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedVariantId(v.id)}
                          aria-pressed={active}
                          className={`px-4 h-11 text-sm border transition-all ${
                            active
                              ? 'border-gold bg-gold/10 text-gold-hi'
                              : 'border-border text-foreground hover:border-foreground/40'
                          } ${disabled ? 'opacity-40 line-through cursor-not-allowed' : ''}`}
                        >
                          {isAr ? v.label_ar : v.label_en}
                        </button>
                      );
                    })}
                  </div>

                  {variant ? (
                    <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <PackageCheck className="w-3.5 h-3.5 text-gold-ink" aria-hidden />
                        {variant.stock > 0
                          ? isAr
                            ? `متوفر · ${variant.stock} وحدة`
                            : `In stock · ${variant.stock} units`
                          : isAr
                            ? 'غير متوفر حالياً'
                            : 'Out of stock'}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider">SKU: {variant.sku}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Quantity Stepper */}
              <div className="mt-6 flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {isAr ? 'الكمية' : 'Quantity'}
                </span>
                <div className="inline-flex items-center rounded-brand-sm border border-border bg-card">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
                    className="grid h-10 w-10 place-items-center text-foreground hover:bg-muted"
                  >
                    <Minus className="h-4 w-4" aria-hidden />
                  </button>
                  <span className="min-w-10 text-center text-sm font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(500, q + 1))}
                    aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                    className="grid h-10 w-10 place-items-center text-foreground hover:bg-muted"
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {price != null && qty > 1 && (
                  <span className="text-sm font-bold tabular-nums text-gold-hi" dir="ltr">
                    {fmtSAR.format(Number(price) * qty)}
                  </span>
                )}
              </div>

              {/* CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={!variant || variant.stock <= 0}
                  onClick={handleAddSelectedVariant}
                  aria-live="polite"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 bg-gradient-to-br from-gold-hi to-gold-lo text-dark font-semibold text-sm uppercase tracking-[0.18em] hover:-translate-y-0.5 hover:shadow-glow-gold transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
                >
                  {added ? (
                    <Check className="w-4 h-4" aria-hidden />
                  ) : (
                    <ShoppingBag className="w-4 h-4" aria-hidden />
                  )}
                  {added
                    ? isAr ? 'تمت الإضافة' : 'Added'
                    : variant && variant.stock <= 0
                      ? isAr ? 'غير متوفر' : 'Out of stock'
                      : isAr ? 'أضف إلى السلة' : 'Add to cart'}
                </button>
                <a
                  {...waLinkProps(
                    isAr
                      ? `${waMsg} — الكمية: ${qty}`
                      : `${waMsg} — Qty: ${qty}`,
                  )}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 border border-gold/60 text-gold-hi hover:bg-gold/10 text-sm uppercase tracking-[0.18em] transition-all"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden />
                  {WHATSAPP_NUMBER
                    ? (isAr ? 'واتساب' : 'WhatsApp')
                    : (isAr ? 'استفسار' : 'Inquire')}
                </a>
                <Link
                  to={`/quote?product=${product.slug}${variant ? `&variant=${variant.sku}` : ''}`}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 border border-border text-foreground hover:border-gold hover:text-gold-hi text-sm uppercase tracking-[0.18em] transition-all"
                >
                  {isAr ? 'عرض سعر' : 'Quote'}
                  <Arrow className="w-4 h-4" aria-hidden />
                </Link>
              </div>

              {brand.footer.phone ? (
                <p className="mt-4 text-[11px] text-muted-foreground">
                  {isAr ? 'أو تواصل هاتفياً:' : 'Or call directly:'}{' '}
                  <a href={`tel:${brand.footer.phone.replace(/\s/g, '')}`} className="text-foreground hover:text-gold-hi" dir="ltr">
                    {brand.footer.phone}
                  </a>
                </p>
              ) : null}

              {/* Story */}
              {story ? (
                <div className="mt-10 pt-8 border-t border-border/60">
                  <h2 className="text-[10px] uppercase tracking-[0.32em] text-gold-ink mb-4">
                    {isAr ? 'قصة المنتج' : 'The Story'}
                  </h2>
                  <p className="text-base leading-[1.75] text-foreground/80 whitespace-pre-line">{story}</p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Tiered Volume & Savings Calculator + Technical Specs & Certifications */}
          <div className="mt-14 pt-12 border-t border-border/60 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Tiered Savings Calculator */}
            {calcUnits.length > 0 && calcBaseUnitPrice > 0 ? (
              <section
                aria-label={isAr ? 'حاسبة التوفير والكميات' : 'Volume & Savings Calculator'}
                className="lg:col-span-5 rounded-2xl border border-gold/30 bg-card p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-hi">
                      <Calculator className="w-4 h-4" aria-hidden />
                      <span>{isAr ? 'حاسبة التوفير الفوري' : 'Instant Savings Calculator'}</span>
                    </div>
                    {calcSavingsPct > 0 ? (
                      <span className="rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 text-xs font-bold text-gold-hi">
                        {isAr ? `وفّر ${calcSavingsPct}%` : `Save ${calcSavingsPct}%`}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2 font-editorial-bold text-2xl text-foreground">
                    {isAr ? 'احسب سعر الكمية والتوفير' : 'Calculate Bulk Price & Savings'}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isAr
                      ? 'كلما زادت الكمية انخفض سعر الوحدة تلقائياً حسب شرائح فحم النخلة.'
                      : 'Unit price drops automatically across Palm Charcoal wholesale tiers.'}
                  </p>

                  {/* Unit tabs */}
                  <div className="mt-5">
                    <span className="block text-[11px] font-semibold text-muted-foreground mb-2">
                      {isAr ? 'وحدة القياس' : 'Pricing Unit'}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {calcUnits.map((u) => {
                        const active = u === activeCalcUnit;
                        return (
                          <button
                            key={u}
                            type="button"
                            onClick={() => {
                              setCalcUnit(u);
                              setCalcQty(u === 'ton' ? 3 : u === 'carton' ? 25 : 50);
                            }}
                            aria-pressed={active}
                            className={`h-11 rounded-xl border text-xs font-semibold transition ${
                              active
                                ? 'border-gold bg-gold/15 text-gold-hi'
                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {isAr ? PRICING_UNIT_LABELS[u].ar : PRICING_UNIT_LABELS[u].en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick quantity presets + manual stepper */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {isAr ? 'الكمية المطلوبة' : 'Quantity'}
                      </span>
                      <span className="text-xs font-semibold text-gold-hi">
                        {isAr ? calcVolumeInfo.labelAr : calcVolumeInfo.labelEn}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {calcPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCalcQty(preset)}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold tabular-nums transition ${
                            calcQty === preset
                              ? 'border-gold bg-gold/15 text-gold-hi'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {preset} {isAr ? PRICING_UNIT_LABELS[activeCalcUnit].ar : PRICING_UNIT_LABELS[activeCalcUnit].en}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCalcQty((q) => Math.max(1, q - (activeCalcUnit === 'ton' ? 1 : 5)))}
                        aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-background hover:border-gold"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={calcQty}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(500, Number(e.target.value) || 1));
                          setCalcQty(v);
                        }}
                        aria-label={isAr ? 'الكمية' : 'Quantity'}
                        className="h-11 w-full rounded-xl border border-border bg-background px-3 text-center text-sm font-bold tabular-nums focus:border-gold focus:outline-none"
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={() => setCalcQty((q) => Math.min(500, q + (activeCalcUnit === 'ton' ? 1 : 5)))}
                        aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-background hover:border-gold"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Summary metrics */}
                  <div className="mt-5 rounded-xl border border-border/70 bg-background/70 p-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{isAr ? 'سعر الوحدة الصافي' : 'Effective unit price'}</span>
                      <span className="font-bold text-foreground tabular-nums" dir="ltr">
                        {fmtSAR.format(calcEffectiveUnitPrice)}
                        {calcEffectiveUnitPrice < calcBaseUnitPrice ? (
                          <span className="ms-2 text-xs text-muted-foreground line-through">
                            {fmtSAR.format(calcBaseUnitPrice)}
                          </span>
                        ) : null}
                      </span>
                    </div>
                    {calcSavings > 0 ? (
                      <div className="flex items-center justify-between text-emerald-400">
                        <span>{isAr ? 'إجمالي التوفير' : 'Total savings'}</span>
                        <span className="font-bold tabular-nums" dir="ltr">
                          -{fmtSAR.format(calcSavings)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : 'VAT (15%)'}</span>
                      <span className="tabular-nums" dir="ltr">{fmtSAR.format(calcVat)}</span>
                    </div>
                    <div className="pt-2 border-t border-border/60 flex items-baseline justify-between">
                      <span className="font-semibold text-foreground">{isAr ? 'الإجمالي شامل الضريبة' : 'Total incl. VAT'}</span>
                      <span className="font-editorial-bold text-2xl text-gold-hi tabular-nums" dir="ltr">
                        {fmtSAR.format(calcGrandTotal)}
                      </span>
                    </div>
                  </div>

                  {calcVolumeInfo.nextThreshold && calcVolumeInfo.nextRate ? (
                    <p className="mt-2.5 text-xs text-gold-hi/90">
                      {isAr
                        ? `أضف ${Math.max(1, calcVolumeInfo.nextThreshold - calcQty)} ${PRICING_UNIT_LABELS[activeCalcUnit].ar} إضافية لفتح خصم ${Math.round(calcVolumeInfo.nextRate * 100)}%.`
                        : `Add ${Math.max(1, calcVolumeInfo.nextThreshold - calcQty)} more ${PRICING_UNIT_LABELS[activeCalcUnit].en} to unlock ${Math.round(calcVolumeInfo.nextRate * 100)}% off.`}
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={handleAddCalculatedQty}
                  className="inline-flex items-center justify-center gap-2 h-12 w-full rounded-xl bg-gradient-to-br from-gold-hi to-gold-lo text-dark font-bold text-sm hover:-translate-y-0.5 transition-all"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden />
                  <span>
                    {isAr
                      ? `أضف ${calcQty} ${PRICING_UNIT_LABELS[activeCalcUnit].ar} إلى السلة`
                      : `Add ${calcQty} ${PRICING_UNIT_LABELS[activeCalcUnit].en} to Cart`}
                  </span>
                </button>
              </section>
            ) : null}

            {/* Enhanced Technical Specifications & Official Certifications */}
            <section
              aria-label={isAr ? 'المواصفات الفنية والشهادات المعتمدة' : 'Technical Specifications & Certifications'}
              className={`${calcUnits.length > 0 && calcBaseUnitPrice > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-6`}
            >
              <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-gold-ink">
                      {isAr ? 'البيانات المخبرية المعتمدة' : 'Lab-Verified Specifications'}
                    </p>
                    <h2 className="mt-1 font-editorial-bold text-2xl text-foreground">
                      {isAr ? 'المواصفات الفنية للمنتج' : 'Technical Specifications'}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold-hi">
                    <BadgeCheck className="w-3.5 h-3.5" aria-hidden />
                    {isAr ? 'مفحوص مخبرياً 2026' : 'Lab Tested 2026'}
                  </span>
                </div>

                {staticProduct?.specs ? (
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      { icon: Timer, label: isAr ? 'مدة الاحتراق' : 'Burn Duration', value: staticProduct.specs.burn },
                      { icon: Sparkles, label: isAr ? 'نسبة الرماد' : 'Ash Content', value: staticProduct.specs.ash },
                      { icon: ShieldCheck, label: isAr ? 'الكربون الثابت' : 'Fixed Carbon', value: staticProduct.specs.carbon },
                      { icon: Droplets, label: isAr ? 'نسبة الرطوبة' : 'Moisture', value: staticProduct.specs.moisture },
                      { icon: Thermometer, label: isAr ? 'أقصى حرارة' : 'Max Heat', value: staticProduct.specs.heat },
                      { icon: Package, label: isAr ? 'خيارات التعبئة' : 'Packaging', value: staticProduct.specs.packaging },
                    ].map((spec) => {
                      const Icon = spec.icon;
                      return (
                        <div
                          key={spec.label}
                          className="rounded-xl border border-border/60 bg-background/60 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Icon className="w-3.5 h-3.5 text-gold-hi shrink-0" aria-hidden />
                            <span>{spec.label}</span>
                          </div>
                          <div className="font-bold text-sm sm:text-base text-foreground tabular-nums" dir="ltr">
                            {spec.value}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {staticProduct && (staticProduct.featuresAr.length > 0 || staticProduct.useCasesAr.length > 0) ? (
                  <div className="mt-6 pt-5 border-t border-border/60 grid sm:grid-cols-2 gap-5">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink mb-2.5">
                        {isAr ? 'أبرز المميزات' : 'Key Advantages'}
                      </h3>
                      <ul className="space-y-2">
                        {(isAr ? staticProduct.featuresAr : staticProduct.featuresEn).map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-sm text-foreground/85">
                            <Check className="w-4 h-4 text-gold-hi shrink-0 mt-0.5" aria-hidden />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink mb-2.5">
                        {isAr ? 'الاستخدامات المثالية' : 'Recommended Uses'}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {(isAr ? staticProduct.useCasesAr : staticProduct.useCasesEn).map((use) => (
                          <span
                            key={use}
                            className="rounded-lg border border-border/70 bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground/85"
                          >
                            {use}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Official Certifications & Compliance */}
              <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-gold-hi" aria-hidden />
                    <h3 className="font-editorial-bold text-xl text-foreground">
                      {isAr ? 'الشهادات المعتمدة والامتثال' : 'Verified Certifications & Compliance'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <Link to="/quality" className="text-gold-hi hover:underline underline-offset-4">
                      {isAr ? 'معايير الجودة' : 'Quality Lab'}
                    </Link>
                    <Link to="/portal/certificates" className="text-muted-foreground hover:text-gold-hi underline underline-offset-4">
                      {isAr ? 'تحميل الشهادات' : 'Download Certs'}
                    </Link>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    {
                      code: 'PC-LAB-2026-01',
                      title: isAr ? 'تحليل مخبري معتمد' : 'Lab Analysis Report',
                      desc: isAr ? 'نسبة كربون ثابت عالية ورماد أبيض منخفض.' : 'Verified high fixed carbon & ultra-low white ash.',
                    },
                    {
                      code: 'PC-MSDS-2026-02',
                      title: isAr ? 'شهادة السلامة MSDS' : 'MSDS Safety Sheet',
                      desc: isAr ? 'اجتياز فحص عدم الاشتعال الذاتي للتخزين والشحن.' : 'Self-heating test passed for safe storage & shipping.',
                    },
                    {
                      code: 'CR 7011423162',
                      title: isAr ? 'توريد وفوترة ZATCA' : 'ZATCA Commercial Ready',
                      desc: isAr ? 'فواتير ضريبية إلكترونية رسمية للمطاعم والموزعين.' : 'Official e-invoicing for HoReCa & distributors.',
                    },
                  ].map((cert) => (
                    <div
                      key={cert.code}
                      className="rounded-xl border border-gold/20 bg-background/60 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <FileCheck2 className="w-4 h-4 text-gold-hi shrink-0" aria-hidden />
                        <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                          {cert.code}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-foreground">{cert.title}</div>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">{cert.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Customer Reviews */}
          <div className="mt-12 pt-10 border-t border-border/60">
            <ProductReviews productId={product.id} isAr={isAr} />
          </div>
        </div>
      </div>

      {/* Mobile Sticky Buy Bar — sits cleanly above MobileBottomNav */}
      {showStickyBar && price != null ? (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="lg:hidden fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom,0px))] z-30 border-t border-gold/30 bg-card/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.28)]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">{name}</p>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-gold-hi tabular-nums" dir="ltr">
                  {fmtSAR.format(Number(price) * qty)}
                </span>
                {variant ? (
                  <span className="text-[11px] text-muted-foreground truncate">
                    · {isAr ? variant.label_ar : variant.label_en} × {qty}
                  </span>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              disabled={!variant || variant.stock <= 0}
              onClick={handleAddSelectedVariant}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 shrink-0 rounded-xl bg-gradient-to-br from-gold-hi to-gold-lo text-dark font-bold text-xs disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden />
              <span>{isAr ? 'أضف للسلة' : 'Add to Cart'}</span>
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
