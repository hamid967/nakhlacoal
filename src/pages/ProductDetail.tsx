import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, Loader2, MessageCircle, Minus, PackageCheck, Plus, ShoppingBag } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { getProduct as getStaticProduct } from '@/data/products';
import { availableUnits, PRICING, type PriceUnit } from '@/data/pricing';
import { brand, waLink } from '@/lib/brand';
import { useCart, type CartUnit } from '@/contexts/CartContext';
import { toast } from 'sonner';
import ProductReviews from '@/components/ProductReviews';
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
            {/* Gallery */}
            <div>
              <div
                className={`relative overflow-hidden border border-border/60 ${
                  activeImage && activeImage.includes('/assets/aistudio/')
                    ? 'aspect-[3/4] bg-[#0d0b09]'
                    : activeImage && /trademark-\d/i.test(activeImage)
                      ? 'aspect-square bg-[#faf7f0]'
                      : 'aspect-square bg-dark'
                }`}
              >
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={name}
                    className={`w-full h-full ${
                      /trademark-\d/i.test(activeImage)
                        ? 'object-contain p-8'
                        : activeImage.includes('/assets/aistudio/')
                          ? 'object-contain'
                          : 'object-cover'
                    }`}
                    loading="eager"
                    decoding="async"
                  />
                ) : (
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-br from-dark via-dark-2 to-dark-3 flex items-center justify-center text-gold/25 font-editorial-bold text-8xl"
                  >
                    ★
                  </div>
                )}
              </div>
              {product.product_images.length > 1 ? (
                <ul role="list" className="mt-4 grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {product.product_images.map((img) => {
                    const thumbIsMark = /trademark-\d/i.test(img.url);
                    return (
                      <li key={img.id}>
                        <button
                          type="button"
                          onClick={() => setActiveImage(img.url)}
                          aria-label={(isAr ? img.alt_ar : img.alt_en) ?? name}
                          className={`aspect-[3/4] w-full overflow-hidden border transition-all ${
                            thumbIsMark ? 'bg-[#faf7f0] p-1' : 'bg-[#0d0b09]'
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

            {/* Details */}
            <div>
              {catName ? (
                <p className="text-[10px] uppercase tracking-[0.32em] text-gold-ink mb-4">{catName}</p>
              ) : null}
              <h1 className="font-editorial-bold text-4xl lg:text-5xl text-foreground leading-tight">{name}</h1>
              {tagline ? (
                <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{tagline}</p>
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
                  onClick={() => {
                    if (!variant) return;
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
                  }}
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
                  href={waLink(
                    isAr
                      ? `${waMsg} — الكمية: ${qty}`
                      : `${waMsg} — Qty: ${qty}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 border border-gold/60 text-gold-hi hover:bg-gold/10 text-sm uppercase tracking-[0.18em] transition-all"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden />
                  {isAr ? 'واتساب' : 'WhatsApp'}
                </a>
                <Link
                  to={`/quote?product=${product.slug}${variant ? `&variant=${variant.sku}` : ''}`}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 border border-border text-foreground hover:border-gold hover:text-gold-hi text-sm uppercase tracking-[0.18em] transition-all"
                >
                  {isAr ? 'عرض سعر' : 'Quote'}
                  <Arrow className="w-4 h-4" aria-hidden />
                </Link>
              </div>


              <p className="mt-4 text-[11px] text-muted-foreground">
                {isAr ? 'أو تواصل هاتفياً:' : 'Or call directly:'}{' '}
                <a href={`tel:${brand.footer.phone.replace(/\s/g, '')}`} className="text-foreground hover:text-gold-hi" dir="ltr">
                  {brand.footer.phone}
                </a>
              </p>

              {/* Story */}
              {story ? (
                <div className="mt-12 pt-10 border-t border-border/60">
                  <h2 className="text-[10px] uppercase tracking-[0.32em] text-gold-ink mb-4">
                    {isAr ? 'قصة المنتج' : 'The Story'}
                  </h2>
                  <p className="text-base leading-[1.75] text-foreground/80 whitespace-pre-line">{story}</p>
                </div>
              ) : null}

              <ProductReviews productId={product.id} isAr={isAr} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
