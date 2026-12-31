import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  BadgePercent,
  Box,
  Flame,
  Headset,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ZoomableImage } from '@/components/ZoomableImage';
import { useSiteTemplate } from '@/lib/siteTemplate';
import { useCart } from '@/contexts/CartContext';
import { availableUnits, bestPrice, UNIT_LABELS, type PriceUnit } from '@/data/pricing';
import { getProduct } from '@/data/products';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { HERO_IMAGE } from './homeImages';

const QUICK_CATEGORIES = [
  { to: '/products/al-nakhla-coal', ar: 'فحم البخور 80 قرصاً', en: 'Incense 80 Discs' },
  { to: '/products/coconut', ar: 'جوز الهند الطبيعي 100%', en: '100% Coconut' },
  { to: '/products/hookah', ar: 'فحم المعسل والشيشة', en: 'Hookah Cubes' },
  { to: '/products/bbq', ar: 'فحم الشواء والرحلات', en: 'BBQ Charcoal' },
  { to: '/wholesale', ar: 'توريد المطاعم والجملة', en: 'Wholesale B2B' },
  { to: '/export', ar: 'التصدير الدولي', en: 'Global Export' },
] as const;

/**
 * 1 · Hero — supports 3 modern layouts controlled by the site template engine:
 *   - editorial-split (balanced editorial split + zoomable product frame)
 *   - cinematic-banner (deep obsidian-emerald luxury campaign frame)
 *   - commerce-showcase (instant above-the-fold quick-add featured card)
 */
export function HomeHero() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const tpl = useSiteTemplate();
  const { add, setOpen } = useCart();

  const featuredSlug = 'coconut';
  const featuredProduct = getProduct(featuredSlug);
  const featuredUnits = availableUnits(featuredSlug);
  const [quickUnit, setQuickUnit] = useState<PriceUnit>(featuredUnits[0] ?? 'kg');
  const quickPrice = bestPrice(featuredSlug, 1, quickUnit);

  const trust = ar
    ? ([
        [Truck, 'توصيل لجميع مدن المملكة'],
        [ShieldCheck, 'فحص مخبري لكل دفعة'],
        [BadgePercent, 'أسعار جملة وتصدير'],
        [Headset, 'دعم مبيعات سريع'],
      ] as const)
    : ([
        [Truck, 'Delivery across KSA'],
        [ShieldCheck, 'Lab-tested batches'],
        [BadgePercent, 'Wholesale & export pricing'],
        [Headset, 'Fast sales support'],
      ] as const);

  const isCinematic = tpl.heroLayout === 'cinematic-banner';
  const isCommerce = tpl.heroLayout === 'commerce-showcase';

  return (
    <section
      aria-labelledby="home-hero-title"
      className="bg-background !pb-10 !pt-8 lg:!pb-14 lg:!pt-12"
    >
      <div className="mx-auto w-full max-w-content px-4 sm:px-6 lg:px-8">
        {/* Main Hero Frame */}
        <div
          className={
            isCinematic
              ? 'relative overflow-hidden rounded-brand-lg border border-gold/40 p-6 sm:p-10 lg:p-12 text-obsidian-foreground shadow-luxe'
              : ''
          }
          style={
            isCinematic
              ? {
                  background:
                    'linear-gradient(135deg, hsl(var(--obsidian)) 0%, hsl(var(--obsidian-3)) 55%, hsl(var(--obsidian-2)) 100%)',
                }
              : undefined
          }
        >
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-7">
              <p
                className={
                  isCinematic
                    ? 'text-xs font-semibold uppercase tracking-[0.22em] text-gold-hi'
                    : 'eyebrow'
                }
              >
                {ar ? 'من سوق الفحم في جدة · علامة مسجلة' : "From Jeddah's Charcoal Souq · Registered Mark"}
              </p>

              <h1
                id="home-hero-title"
                className={`mt-3 [text-wrap:balance] ${isCinematic ? 'text-obsidian-foreground' : 'text-foreground'}`}
              >
                {ar ? (
                  <>
                    فحم النخلة —{' '}
                    <span className={isCinematic ? 'text-gold-hi' : 'text-gold-ink'}>جمرة</span>{' '}
                    تليق بمجلسك
                  </>
                ) : (
                  <>
                    Palm Charcoal — an{' '}
                    <span className={isCinematic ? 'text-gold-hi' : 'text-gold-ink'}>ember</span>{' '}
                    worthy of your majlis
                  </>
                )}
              </h1>

              <p
                className={`lead mt-4 ${
                  isCinematic ? '!text-obsidian-muted' : ''
                }`}
              >
                {ar ? (
                  <>
                    فحم المعسل والبخور والشواء وجوز الهند بمواصفات ثابتة: رطوبة{' '}
                    <span dir="ltr" className="inline-block whitespace-nowrap tabular-nums" style={{ unicodeBidi: 'isolate' }}>{BENCHMARK_SPECS.moisture.value}</span>، ورماد{' '}
                    <span dir="ltr" className="inline-block whitespace-nowrap tabular-nums" style={{ unicodeBidi: 'isolate' }}>{BENCHMARK_SPECS.ash.value}</span>، واحتراق{' '}
                    {BENCHMARK_SPECS.burn.valueAr} عبر تشكيلتنا.
                  </>
                ) : (
                  `Hookah, incense, BBQ and coconut charcoal with consistent specs: ${BENCHMARK_SPECS.moisture.value} moisture, ${BENCHMARK_SPECS.ash.value} ash, and ${BENCHMARK_SPECS.burn.valueEn.toLowerCase()} burn across our range.`
                )}
              </p>

              {/* Spec Highlights Inline Text Row (zero-pill discipline) */}
              <div
                className={`mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium ${
                  isCinematic ? 'text-gold-hi' : 'text-gold-ink'
                }`}
              >
                <span className="tabular-nums">
                  {ar ? (
                    <>كربون ثابت <span dir="ltr" className="inline-block whitespace-nowrap" style={{ unicodeBidi: 'isolate' }}>{BENCHMARK_SPECS.carbon.value}</span></>
                  ) : (
                    `${BENCHMARK_SPECS.carbon.value} Fixed Carbon`
                  )}
                </span>
                <span aria-hidden>·</span>
                <span className="tabular-nums">
                  {ar ? (
                    <>رماد <span dir="ltr" className="inline-block whitespace-nowrap" style={{ unicodeBidi: 'isolate' }}>{BENCHMARK_SPECS.ash.value}</span></>
                  ) : (
                    `${BENCHMARK_SPECS.ash.value} Ash`
                  )}
                </span>
                <span aria-hidden>·</span>
                <span className="tabular-nums">{ar ? `حرارة ${BENCHMARK_SPECS.heat.valueAr}` : `${BENCHMARK_SPECS.heat.valueEn} Peak Heat`}</span>
                <span aria-hidden>·</span>
                <span>{ar ? 'فاتورة ZATCA ضريبية' : 'ZATCA VAT Invoice'}</span>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/products/coconut" className="btn-gold">
                  <Flame className="h-4 w-4" aria-hidden />
                  {ar ? 'تسوق فحم النخلة — جوز الهند' : 'Shop Al Nakhla Coconut'}
                </Link>
                <a
                  href="#shop"
                  className={
                    isCinematic
                      ? 'inline-flex min-h-12 items-center justify-center gap-2 rounded-brand-sm border border-gold-hi/45 px-5 py-2.5 text-sm font-semibold text-obsidian-foreground hover:border-gold-hi hover:bg-ivory/5 transition'
                      : 'btn-ghost-gold'
                  }
                >
                  {ar ? 'تصفح كل الأصناف' : 'Browse All Lines'}
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
                </a>
              </div>

              <p
                className={`mt-4 text-sm ${
                  isCinematic ? 'text-obsidian-muted' : 'text-muted-foreground'
                }`}
              >
                {ar
                  ? 'للأفراد: اطلب مباشرة من المتجر. للمطاعم والموزعين والمستوردين: '
                  : 'Retail buyers order from the shop. Restaurants, distributors and importers: '}
                <Link
                  to="/quote"
                  className={`font-semibold underline underline-offset-4 ${
                    isCinematic ? 'text-gold-hi' : 'text-gold-ink'
                  }`}
                >
                  {ar ? 'اطلب عينة أو عرض سعر' : 'request a sample or quote'}
                </Link>
                <span aria-hidden className="mx-2 opacity-50">·</span>
                <Link
                  to="/studio-3d"
                  className={`inline-flex items-center gap-1 font-semibold underline underline-offset-4 ${
                    isCinematic ? 'text-gold-hi' : 'text-gold-ink'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" aria-hidden />
                  {ar ? 'معاينة ثلاثية الأبعاد 3D' : 'Interactive 3D Studio'}
                </Link>
              </p>
            </div>

            {/* Right Visual / Instant Commerce Column */}
            <div className="lg:col-span-5 flex justify-center">
              {isCommerce && featuredProduct ? (
                <div className="w-full max-w-[360px] rounded-brand-lg border border-gold/40 bg-surface p-4 shadow-luxe space-y-3.5">
                  <div className="flex items-center justify-between text-xs text-gold-ink font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden />
                      {ar ? 'الأكثر طلباً — طلب فوري' : 'Bestseller · Quick Order'}
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">100% Natural</span>
                  </div>
                  <ZoomableImage
                    src={HERO_IMAGE.src}
                    alt={
                      ar
                        ? 'فحم النخلة الأصلي — فحم طبيعي 100% من قشر جوز الهند (1 كجم)'
                        : 'Original Al Nakhla — 100% Natural Coconut Charcoal (1 kg)'
                    }
                    caption={ar ? 'فحم النخلة الأصلي · جوز الهند 1 كجم' : 'Original Al Nakhla · 1 kg Coconut'}
                    isAr={ar}
                    priority
                    className="mx-auto aspect-[4/5] max-h-[270px] w-full rounded-brand-md border border-gold/30 bg-surface-2"
                    imgClassName="object-contain p-1.5"
                  />
                  <div>
                    <h2 className="!font-body text-base font-bold text-foreground">
                      {ar ? 'فحم النخلة الأصلي — جوز الهند الطبيعي' : 'Original Al Nakhla — Natural Coconut'}
                    </h2>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {featuredUnits.map((u) => {
                        const active = quickUnit === u;
                        return (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setQuickUnit(u)}
                            className={`rounded-brand-sm border py-1.5 text-xs font-semibold transition ${
                              active
                                ? 'border-gold bg-gold text-obsidian'
                                : 'border-border bg-background text-muted-foreground hover:border-gold/50'
                            }`}
                          >
                            {ar ? UNIT_LABELS[u].ar : UNIT_LABELS[u].en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div>
                      <span className="text-xl font-bold font-mono tabular-nums text-gold-ink">
                        {quickPrice.toLocaleString(ar ? 'ar-SA' : 'en-US')}
                      </span>{' '}
                      <span className="text-xs text-muted-foreground">{ar ? 'ر.س' : 'SAR'}</span>
                    </div>
                    <button
                      type="button"
                      className="btn-gold !min-h-10 !px-4 !py-2 !text-xs"
                      onClick={() => {
                        add({
                          slug: featuredProduct.slug,
                          nameAr: 'فحم النخلة الأصلي — جوز الهند',
                          nameEn: 'Original Al Nakhla — Coconut',
                          image: featuredProduct.image,
                          unit: quickUnit,
                          qty: 1,
                        });
                        setOpen(true);
                      }}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                      {ar ? 'أضف للسلة' : 'Add to cart'}
                    </button>
                  </div>
                </div>
              ) : (
                <ZoomableImage
                  src={HERO_IMAGE.src}
                  alt={
                    ar
                      ? 'فحم النخلة الأصلي — فحم طبيعي 100% من قشر جوز الهند لجميع الأغراض (1 كجم)'
                      : 'Original Al Nakhla 100% natural coconut-shell charcoal pack (1 kg)'
                  }
                  caption={ar ? 'فحم النخلة الأصلي · 100% جوز الهند' : 'Original Al Nakhla · 100% Coconut'}
                  isAr={ar}
                  priority
                  className={`w-full max-w-[290px] sm:max-w-[330px] aspect-[4/5] rounded-brand-lg border ${
                    isCinematic ? 'border-gold/55 bg-obsidian/30' : 'border-gold/35 bg-surface-2'
                  } shadow-luxe`}
                  imgClassName="object-contain p-2"
                />
              )}
            </div>
          </div>
        </div>

        {/* Modern Quick Category Jump Bar */}
        {tpl.showQuickCategoryBar && (
          <nav
            aria-label={ar ? 'وصول سريع للتصنيفات' : 'Quick category shortcuts'}
            className="mt-6 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {QUICK_CATEGORIES.map((cat) => (
              <Link
                key={cat.to}
                to={cat.to}
                className="shrink-0 whitespace-nowrap rounded-brand-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:border-gold hover:text-gold-ink"
              >
                {ar ? cat.ar : cat.en}
              </Link>
            ))}
          </nav>
        )}

        {/* Trust Proof Strip */}
        {tpl.showTrustStrip && (
          <ul
            className="mt-8 grid w-full grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            aria-label={ar ? 'مزايا الشراء' : 'Why buy from us'}
          >
            {trust.map(([Icon, text]) => (
              <li
                key={text}
                className="flex items-center gap-3 rounded-brand-md border border-border bg-surface p-3 text-sm font-medium"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-gold-hi">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        )}
        {/* Calm Editorial Scroll Cue */}
        <div className="mt-8 flex justify-center">
          <a
            href="#trademarks"
            onClick={(e) => {
              const target = document.getElementById('trademarks') || document.getElementById('shop');
              if (target) {
                e.preventDefault();
                const reduce = document.documentElement.getAttribute('data-reduce-motion') === '1';
                target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
              }
            }}
            className="group inline-flex flex-col items-center gap-2 text-[11px] font-medium tracking-[0.22em] text-muted-foreground transition-colors hover:text-gold-ink focus-visible:text-gold-ink"
            aria-label={ar ? 'انتقل إلى الأقسام التالية' : 'Scroll to explore more sections'}
          >
            <span className={ar ? 'font-arabic tracking-normal text-xs' : 'uppercase'}>
              {ar ? 'مرّر للاستكشاف' : 'Scroll'}
            </span>
            <span
              aria-hidden
              className="block h-7 w-px bg-gold-ink/70 scroll-cue-line"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
