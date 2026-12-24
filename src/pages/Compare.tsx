import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, ShoppingBag, X } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHero } from '@/components/PageHero';
import { useCompare } from '@/contexts/CompareContext';
import { useCart } from '@/contexts/CartContext';
import { getProduct, products, type Product } from '@/data/products';
import { availableUnits, bestPrice, UNIT_LABELS, type PriceUnit } from '@/data/pricing';
import { toast } from 'sonner';
import { numberLocale, tx } from '@/i18n/tx';

interface ComparePreset {
  id: string;
  labelAr: string;
  labelEn: string;
  slugs: string[];
}

const COMPARE_PRESETS: ComparePreset[] = [
  {
    id: 'horeca',
    labelAr: 'المطاعم والمقاهي',
    labelEn: 'Restaurants & Lounges',
    slugs: ['compressed', 'hookah', 'coconut'],
  },
  {
    id: 'bbq',
    labelAr: 'الشواء والرحلات',
    labelEn: 'BBQ & Outdoor',
    slugs: ['bbq', 'coconut', 'compressed'],
  },
  {
    id: 'aroma',
    labelAr: 'البخور والشيشة',
    labelEn: 'Incense & Shisha',
    slugs: ['incense', 'hookah', 'coconut'],
  },
  {
    id: 'export',
    labelAr: 'الجملة والتصدير',
    labelEn: 'Wholesale & Export',
    slugs: ['compressed', 'coconut', 'export'],
  },
];

function parseBurnMinutes(raw: string): number | null {
  const numMatch = raw.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  const val = Number(numMatch[1]);
  if (!Number.isFinite(val)) return null;
  if (/h/i.test(raw)) return val * 60;
  return val;
}

function parseFirstNumber(raw: string): number | null {
  const m = raw.match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

type SpecRow = {
  key: string;
  label: string;
  get: (p: Product) => string;
  score?: (p: Product) => number | null;
  direction?: 'higher' | 'lower';
};

export default function Compare() {
  const { items, toggle, replace, remove, clear, has, isFull } = useCompare();
  const { add, setOpen } = useCart();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar') ?? true;
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const [selectedUnits, setSelectedUnits] = useState<Record<string, PriceUnit>>({});
  const [addedSlug, setAddedSlug] = useState<string | null>(null);

  const selected = useMemo(
    () => items.map((s) => getProduct(s)).filter((p): p is Product => Boolean(p)),
    [items],
  );

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 2 }).format(n);

  const getUnitFor = (slug: string): PriceUnit => {
    const units = availableUnits(slug);
    const chosen = selectedUnits[slug];
    if (chosen && units.includes(chosen)) return chosen;
    return units[0] ?? 'kg';
  };

  const rows: SpecRow[] = [
    {
      key: 'burn',
      label: isAr ? 'مدة الاحتراق' : tx('Burn time'),
      get: (p) => tx(p.specs.burn),
      score: (p) => parseBurnMinutes(p.specs.burn),
      direction: 'higher',
    },
    {
      key: 'heat',
      label: isAr ? 'درجة الحرارة' : tx('Heat output'),
      get: (p) => tx(p.specs.heat),
      score: (p) => parseFirstNumber(p.specs.heat),
      direction: 'higher',
    },
    {
      key: 'carbon',
      label: isAr ? 'نسبة الكربون' : tx('Fixed carbon'),
      get: (p) => tx(p.specs.carbon),
      score: (p) => parseFirstNumber(p.specs.carbon),
      direction: 'higher',
    },
    {
      key: 'ash',
      label: isAr ? 'نسبة الرماد' : tx('Ash content'),
      get: (p) => tx(p.specs.ash),
      score: (p) => parseFirstNumber(p.specs.ash),
      direction: 'lower',
    },
    {
      key: 'moisture',
      label: isAr ? 'الرطوبة' : tx('Moisture'),
      get: (p) => tx(p.specs.moisture),
      score: (p) => parseFirstNumber(p.specs.moisture),
      direction: 'lower',
    },
    {
      key: 'packaging',
      label: isAr ? 'التغليف المتاح' : tx('Packaging'),
      get: (p) => tx(p.specs.packaging),
    },
    {
      key: 'uses',
      label: isAr ? 'أفضل الاستخدامات' : tx('Best for'),
      get: (p) => (isAr ? p.useCasesAr : tx(p.useCasesEn)).join(' · '),
    },
  ];

  const getWinners = (row: SpecRow): Set<string> => {
    if (!row.score || !row.direction || selected.length < 2) return new Set();
    const scored = selected
      .map((p) => ({ slug: p.slug, val: row.score!(p) }))
      .filter((x): x is { slug: string; val: number } => x.val !== null);
    if (scored.length < 2) return new Set();
    const vals = scored.map((s) => s.val);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    if (min === max) return new Set();
    const target = row.direction === 'higher' ? max : min;
    return new Set(scored.filter((s) => s.val === target).map((s) => s.slug));
  };

  const handleAddToCart = (p: Product) => {
    const unit = getUnitFor(p.slug);
    add({
      slug: p.slug,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      image: p.image,
      unit,
      qty: 1,
    });
    setAddedSlug(p.slug);
    window.setTimeout(() => setAddedSlug((cur) => (cur === p.slug ? null : cur)), 1500);
    toast.success(
      isAr ? `تمت إضافة ${p.nameAr} إلى السلة` : tx`Added ${p.nameEn} to cart`,
      {
        action: {
          label: isAr ? 'عرض السلة' : tx('View cart'),
          onClick: () => setOpen(true),
        },
      },
    );
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'}>
      <SEO
        title={isAr ? 'مقارنة المنتجات — فحم النخلة' : tx('Compare Products — Palm Charcoal')}
        description={
          isAr
            ? 'قارن المواصفات الفنية والأسعار بين منتجات فحم النخلة وأضف الأنسب إلى السلة مباشرة.'
            : tx('Compare Palm Charcoal technical specs and SAR pricing side by side and add directly to cart.')
        }
        path="/compare"
      />
      <PageHero
        eyebrow={isAr ? 'أداة المقارنة الذكية' : tx('Smart Comparison')}
        title={isAr ? 'قارن منتجاتنا واختر الأنسب' : tx('Compare & Choose Your Charcoal')}
        subtitle={
          isAr
            ? 'اختر حتى 4 منتجات للمقارنة الفورية في مدة الاحتراق، نسبة الرماد، الحرارة، والأسعار.'
            : tx('Pick up to 4 products to compare burn time, ash, heat output, and SAR unit pricing.')
        }
      />

      <section className="section-tight">
        <div className="container space-y-6">
          {/* Quick Presets + Inline Product Selector */}
          <div className="rounded-2xl border-luxe bg-surface p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-gold-hi">
                  {isAr ? 'مقارنات سريعة جاهزة' : tx('Quick Comparison Presets')}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isAr
                    ? `تم اختيار ${selected.length} من 4 منتجات`
                    : tx`${selected.length} of 4 products selected`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {COMPARE_PRESETS.map((preset) => {
                  const isActive =
                    preset.slugs.length === items.length &&
                    preset.slugs.every((s) => items.includes(s));
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => replace(preset.slugs)}
                      aria-pressed={isActive}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                        isActive
                          ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi))] text-[hsl(var(--ink))] font-bold'
                          : 'border-[hsl(var(--border))] bg-[hsl(var(--background))] text-foreground/80 hover:border-[hsl(var(--gold-hi)/0.5)]'
                      }`}
                    >
                      {isAr ? preset.labelAr : tx(preset.labelEn)}
                    </button>
                  );
                })}
                {selected.length > 0 && (
                  <button
                    type="button"
                    onClick={clear}
                    className="px-2.5 py-1.5 text-xs text-muted-foreground hover:text-gold-hi transition-colors whitespace-nowrap"
                  >
                    {isAr ? 'مسح الكل' : tx('Clear all')}
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-gold/10 pt-4">
              <div className="mb-2.5 text-xs text-muted-foreground">
                {isAr
                  ? 'أو أضف وأزل المنتجات مباشرة من القائمة:'
                  : tx('Or add & remove products directly:')}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {products.map((p) => {
                  const active = has(p.slug);
                  const disabled = !active && isFull;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggle(p.slug)}
                      aria-pressed={active}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-start transition ${
                        active
                          ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.12)] text-foreground'
                          : 'border-[hsl(var(--border))] bg-[hsl(var(--background))] text-muted-foreground hover:border-[hsl(var(--gold-hi)/0.4)] hover:text-foreground disabled:opacity-45'
                      }`}
                    >
                      <img
                        src={p.image}
                        alt=""
                        className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {isAr ? p.nameAr.split('—')[0].trim() : tx(p.nameEn.split('—')[0].trim())}
                      </span>
                      {active ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--gold-hi))]" aria-hidden />
                      ) : (
                        <Plus className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {selected.length < 2 ? (
            <div className="rounded-2xl border-luxe bg-surface px-6 py-14 text-center">
              <p className="text-base font-medium text-foreground">
                {isAr
                  ? 'اختر منتجين على الأقل من الأعلى أو جرّب إحدى المقارنات الجاهزة'
                  : tx('Select at least 2 products above or try one of the quick presets')}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {isAr
                  ? 'سيتم إبراز أفضل قيمة تلقائياً في مدة الاحتراق، الرماد، والحرارة مع الأسعار المباشرة.'
                  : tx('Best burn time, ash, and heat specs are highlighted automatically with live SAR prices.')}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => replace(COMPARE_PRESETS[0].slugs)}
                  className="btn-gold"
                >
                  {isAr ? 'مقارنة المطاعم والمقاهي فوراً' : tx('Compare HoReCa Top Picks')}
                </button>
                <Link to="/products" className="btn-ghost-gold">
                  {isAr ? 'تصفح كل المنتجات' : tx('Browse full catalog')} <Arrow className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border-luxe bg-surface">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gold/15">
                    <th className="w-44 p-4 text-start text-xs font-semibold text-gold-ink align-bottom">
                      {isAr ? 'المواصفة / السعر' : tx('Spec / Pricing')}
                    </th>
                    {selected.map((p) => (
                      <th key={p.slug} className="min-w-[230px] p-4 align-top">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => remove(p.slug)}
                            className="absolute top-0 end-0 rounded-md p-1 text-muted-foreground hover:bg-white/10 hover:text-gold-hi"
                            aria-label={isAr ? 'إزالة من المقارنة' : tx('Remove from comparison')}
                          >
                            <X className="h-4 w-4" />
                          </button>
                          <div className="mb-3 aspect-[5/4] overflow-hidden rounded-xl border-luxe bg-black/30">
                            <img
                              src={p.image}
                              alt={isAr ? p.nameAr : tx(p.nameEn)}
                              className={`h-full w-full ${
                                p.isTrademarkImage || p.isPosterImage ? 'object-contain p-2' : 'object-cover'
                              }`}
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                          <Link
                            to={`/products/${p.slug}`}
                            className={`block text-start text-base text-gold-hi hover:text-gold ${
                              isAr ? 'font-arabic font-bold' : 'font-display'
                            }`}
                          >
                            {isAr ? p.nameAr : tx(p.nameEn)}
                          </Link>
                          <p className="mt-1 text-start text-xs font-normal text-muted-foreground">
                            {isAr ? p.taglineAr : tx(p.taglineEn)}
                          </p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Interactive Price & Unit Row */}
                  <tr className="border-b border-gold/15 bg-[hsl(var(--gold-hi)/0.04)]">
                    <td className="p-4 text-xs font-semibold text-gold-ink align-top">
                      {isAr ? 'السعر والوحدة' : tx('Unit Pricing')}
                    </td>
                    {selected.map((p) => {
                      const units = availableUnits(p.slug);
                      const unit = getUnitFor(p.slug);
                      const unitPrice = bestPrice(p.slug, 1, unit);
                      const uLabel = isAr ? UNIT_LABELS[unit]?.ar : tx(UNIT_LABELS[unit]?.en);
                      return (
                        <td key={p.slug} className="p-4 align-top">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-lg font-bold tabular-nums text-[hsl(var(--gold-hi))]">
                              {fmt(unitPrice)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {isAr ? `ر.س / ${uLabel}` : tx`SAR / ${uLabel}`}
                            </span>
                          </div>
                          {units.length > 1 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {units.map((u) => (
                                <button
                                  key={u}
                                  type="button"
                                  onClick={() =>
                                    setSelectedUnits((prev) => ({ ...prev, [p.slug]: u }))
                                  }
                                  aria-pressed={unit === u}
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition whitespace-nowrap ${
                                    unit === u
                                      ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.18)] text-foreground'
                                      : 'border-[hsl(var(--border))] text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  {isAr ? UNIT_LABELS[u]?.ar : tx(UNIT_LABELS[u]?.en)}
                                </button>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {rows.map((row) => {
                    const winners = getWinners(row);
                    return (
                      <tr key={row.key} className="border-b border-gold/10 last:border-0">
                        <td className="p-4 text-xs font-medium text-muted-foreground align-top">
                          {row.label}
                        </td>
                        {selected.map((p) => {
                          const isWinner = winners.has(p.slug);
                          return (
                            <td
                              key={p.slug}
                              className={`p-4 align-top tabular-nums ${
                                isWinner
                                  ? 'bg-[hsl(var(--gold-hi)/0.07)] font-semibold text-foreground'
                                  : 'text-gold-hi/90'
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span>{row.get(p)}</span>
                                {isWinner && (
                                  <span className="text-[11px] font-semibold text-[hsl(var(--gold-hi))]">
                                    · {isAr ? 'الأفضل' : tx('Best')}
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Direct Buy & Details Action Row */}
                  <tr>
                    <td className="p-4 text-xs text-muted-foreground">
                      {isAr ? 'الطلب السريع' : tx('Quick Order')}
                    </td>
                    {selected.map((p) => {
                      const isAdded = addedSlug === p.slug;
                      return (
                        <td key={p.slug} className="p-4">
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => handleAddToCart(p)}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[hsl(var(--gold-hi))] px-4 py-2.5 text-xs font-bold text-[hsl(var(--ink))] transition hover:opacity-90 whitespace-nowrap"
                            >
                              {isAdded ? (
                                <Check className="h-3.5 w-3.5" aria-hidden />
                              ) : (
                                <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                              )}
                              <span>
                                {isAdded
                                  ? isAr
                                    ? 'تمت الإضافة للسلة'
                                    : tx('Added to Cart')
                                  : isAr
                                    ? 'أضف للسلة'
                                    : tx('Add to Cart')}
                              </span>
                            </button>
                            <Link
                              to={`/products/${p.slug}`}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[hsl(var(--border))] px-4 py-2 text-xs font-medium text-foreground/85 transition hover:border-[hsl(var(--gold-hi)/0.5)] whitespace-nowrap"
                            >
                              <span>{isAr ? 'التفاصيل الكاملة' : tx('Full Details')}</span>
                              <Arrow className="h-3.5 w-3.5" aria-hidden />
                            </Link>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
