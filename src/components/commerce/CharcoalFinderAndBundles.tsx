import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Flame,
  Package,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import { toast } from 'sonner';
import { getProduct } from '@/data/products';
import { bestPrice, UNIT_LABELS, type PriceUnit } from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';
import { numberLocale, tx } from '@/i18n/tx';

type BundleItem = {
  slug: string;
  unit: PriceUnit;
  qty: number;
};

type BundleDef = {
  id: string;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  items: BundleItem[];
  savingsPct: number;
  highlight?: boolean;
};

const BUNDLES: BundleDef[] = [
  {
    id: 'majlis-hospitality',
    badgeAr: 'الأكثر طلباً للمجالس',
    badgeEn: 'Most Popular for Majlis',
    titleAr: 'باقة الضيافة والمجالس',
    titleEn: 'Majlis & Hospitality Pack',
    descAr: 'فحم بخور سريع الاشتعال مع فحم جوز الهند الأصلي — مثالية للمجالس والعود والضيافة اليومية.',
    descEn: 'Quick-light incense discs paired with 100% natural coconut charcoal for daily majlis & oud.',
    items: [
      { slug: 'incense', unit: 'carton', qty: 1 },
      { slug: 'coconut', unit: 'kg', qty: 2 },
    ],
    savingsPct: 12,
  },
  {
    id: 'family-bbq-kashta',
    badgeAr: 'جاهزة للكشتة والرحلات',
    badgeEn: 'BBQ & Outdoor Ready',
    titleAr: 'باقة الكشتة والشواء العائلي',
    titleEn: 'Family BBQ & Kashta Pack',
    descAr: 'كرتون فحم الشواء (+3 ساعات حرارة 700°C) مع عبوتين فحم جوز الهند الطبيعي للطبخ البطيء والشاي.',
    descEn: '1 carton BBQ charcoal (3+ hrs at 700°C) plus 2 kg natural coconut cubes for slow cooking.',
    items: [
      { slug: 'bbq', unit: 'carton', qty: 1 },
      { slug: 'coconut', unit: 'kg', qty: 2 },
    ],
    savingsPct: 14,
    highlight: true,
  },
  {
    id: 'horeca-trial-kit',
    badgeAr: 'للمطاعم والمقاهي',
    badgeEn: 'For Restaurants & Lounges',
    titleAr: 'باقة التجربة التجارية (HoReCa)',
    titleEn: 'HoReCa Commercial Trial Kit',
    descAr: 'كرتونان فحم مطاعم مضغوط (+4 ساعات) + كرتونان فحم معسل جوز الهند لتجربة الأداء قبل عقد التوريد.',
    descEn: '2 cartons commercial grill charcoal (4+ hrs) + 2 cartons coconut shisha cubes to test on-site.',
    items: [
      { slug: 'compressed', unit: 'carton', qty: 2 },
      { slug: 'hookah', unit: 'carton', qty: 2 },
    ],
    savingsPct: 15,
  },
];

type UseGoal = 'bbq' | 'shisha' | 'incense' | 'commercial';
type UsageVolume = 'home' | 'weekly' | 'commercial';
type HeatPriority = 'long_burn' | 'quick_light' | 'odorless' | 'max_heat';

function resolveQuizRecommendation(
  goal: UseGoal,
  volume: UsageVolume,
  priority: HeatPriority,
): {
  slug: string;
  unit: PriceUnit;
  qty: number;
  reasonAr: string;
  reasonEn: string;
} {
  if (goal === 'incense' || priority === 'quick_light') {
    return {
      slug: 'incense',
      unit: 'carton',
      qty: volume === 'commercial' ? 5 : 1,
      reasonAr: 'أقراص بخور فحم النخلة تشتعل خلال 10 ثوانٍ بدون رائحة وتبرز نقاء العود والبخور.',
      reasonEn: 'Quick-light incense discs ignite in 10 seconds completely odor-free for pure oud aroma.',
    };
  }
  if (goal === 'shisha') {
    return {
      slug: 'hookah',
      unit: 'carton',
      qty: volume === 'commercial' ? 10 : volume === 'weekly' ? 2 : 1,
      reasonAr: 'مكعبات جوز الهند 100% تحافظ على النكهة الأصلية مع أقل من 1.5% رماد أبيض لمدة +90 دقيقة.',
      reasonEn: '100% coconut cubes keep pure shisha flavor with <1.5% white ash for 90+ minutes.',
    };
  }
  if (goal === 'commercial' || volume === 'commercial') {
    return {
      slug: 'compressed',
      unit: 'carton',
      qty: volume === 'commercial' ? 15 : 3,
      reasonAr: 'فحم المطاعم والمقاهي المضغوط يعطي أطول احتراق (+4 ساعات) وحرارة +750°C بأعلى كفاءة اقتصادية.',
      reasonEn: 'High-density commercial charcoal burns 4+ hours at 750°C+ with the lowest cost per service.',
    };
  }
  if (priority === 'odorless') {
    return {
      slug: 'coconut',
      unit: volume === 'weekly' ? 'carton' : 'kg',
      qty: volume === 'weekly' ? 1 : 5,
      reasonAr: 'فحم النخلة الأصلي من قشر جوز الهند الطبيعي يمنحك حرارة متساوية بدون رائحة ورماد أقل من 2%.',
      reasonEn: 'Original natural coconut charcoal provides odorless, even heat with <2% ash.',
    };
  }
  return {
    slug: 'bbq',
    unit: volume === 'weekly' ? 'carton' : 'kg',
    qty: volume === 'weekly' ? 1 : 5,
    reasonAr: 'فحم الشواء والرحلات يقدم حرارة ثابتة +700°C لمدة +3 ساعات دون لهب مفاجئ.',
    reasonEn: 'Outdoor BBQ charcoal delivers steady 700°C+ heat for 3+ hours without flare-ups.',
  };
}

export default function CharcoalFinderAndBundles() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const { add, setOpen } = useCart();

  // 3-step Quiz state
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [goal, setGoal] = useState<UseGoal>('bbq');
  const [volume, setVolume] = useState<UsageVolume>('home');
  const [priority, setPriority] = useState<HeatPriority>('long_burn');

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 0 }).format(n);

  const recommendation = useMemo(
    () => resolveQuizRecommendation(goal, volume, priority),
    [goal, volume, priority],
  );
  const recProduct = useMemo(() => getProduct(recommendation.slug), [recommendation.slug]);
  const recUnitPrice = bestPrice(recommendation.slug, recommendation.qty, recommendation.unit);
  const recTotal = recUnitPrice * recommendation.qty;

  const handleAddBundle = (bundle: BundleDef) => {
    for (const item of bundle.items) {
      const p = getProduct(item.slug);
      add({
        slug: item.slug,
        nameAr: p?.nameAr ?? item.slug,
        nameEn: p?.nameEn ?? item.slug,
        image: p?.image,
        unit: item.unit,
        qty: item.qty,
      });
    }
    setOpen(true);
    toast.success(
      isAr
        ? `تمت إضافة «${bundle.titleAr}» بالكامل إلى السلة`
        : tx`Added "${bundle.titleEn}" to your cart`,
    );
  };

  const handleAddQuizPick = () => {
    add({
      slug: recommendation.slug,
      nameAr: recProduct?.nameAr ?? recommendation.slug,
      nameEn: recProduct?.nameEn ?? recommendation.slug,
      image: recProduct?.image,
      unit: recommendation.unit,
      qty: recommendation.qty,
    });
    setOpen(true);
    toast.success(
      isAr
        ? `تمت إضافة اختيارك المناسب إلى السلة`
        : tx(`Added your recommended charcoal to cart`),
    );
  };

  return (
    <section
      dir={isAr ? 'rtl' : 'ltr'}
      className="py-14 lg:py-20 border-t border-border/60 bg-background"
      aria-label={isAr ? 'باقات التوفير ومستشار اختيار الفحم' : tx('Savings Bundles & Charcoal Finder')}
    >
      <div className="container space-y-14">
        {/* Part 1: Ready-Made Savings Bundles */}
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-gold-ink mb-2">
                <Tag className="w-4 h-4" aria-hidden />
                <span>{isAr ? 'باقات التوفير الجاهزة' : tx('Ready-Made Savings Bundles')}</span>
              </div>
              <h2 className="font-editorial-bold text-3xl sm:text-4xl text-foreground">
                {isAr ? 'باقات مختارة جاهزة بضغطة واحدة' : tx('Curated Packs — 1-Tap Add to Cart')}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-muted-foreground">
                {isAr
                  ? 'وفّر وقت الاختيار واحصل على أفضل توليفة من فحم النخلة الأصلي لمجلسك أو كشتتك أو مطعمك.'
                  : tx('Skip the guesswork with curated Palm Charcoal packs built for hospitality, outdoor BBQ, and HoReCa trials.')}
              </p>
            </div>
            <Link
              to="/compare"
              className="text-xs font-semibold text-gold-hi hover:underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>{isAr ? 'أو قارن بين جميع المنتجات' : tx('Or compare all grades')}</span>
              <Arrow className="w-3.5 h-3.5" aria-hidden />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BUNDLES.map((bundle) => {
              const bundleTotal = bundle.items.reduce(
                (sum, it) => sum + bestPrice(it.slug, it.qty, it.unit) * it.qty,
                0,
              );
              const compareAt = Math.round(bundleTotal / (1 - bundle.savingsPct / 100));
              return (
                <article
                  key={bundle.id}
                  className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 transition-all ${
                    bundle.highlight
                      ? 'border-gold/55 bg-card shadow-[0_0_0_1px_hsl(46_90%_50%/0.2)]'
                      : 'border-border/70 bg-card/80 hover:border-gold/40'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-hi">
                        {isAr ? bundle.badgeAr : tx(bundle.badgeEn)}
                      </span>
                      <span className="text-xs font-bold text-emerald-400">
                        {isAr ? `قيمة مضافة ${bundle.savingsPct}%` : tx`Save ~${bundle.savingsPct}%`}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-editorial-bold text-xl text-foreground">
                        {isAr ? bundle.titleAr : tx(bundle.titleEn)}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {isAr ? bundle.descAr : tx(bundle.descEn)}
                      </p>
                    </div>

                    <ul className="space-y-2 pt-3 border-t border-border/60 text-xs">
                      {bundle.items.map((it) => {
                        const prod = getProduct(it.slug);
                        return (
                          <li key={`${bundle.id}-${it.slug}`} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-foreground/90 min-w-0">
                              <Check className="w-3.5 h-3.5 text-gold-hi shrink-0" aria-hidden />
                              <span className="truncate">{isAr ? prod?.nameAr : tx(prod?.nameEn)}</span>
                            </span>
                            <span className="font-semibold text-muted-foreground shrink-0">
                              {it.qty} {tx(UNIT_LABELS[it.unit][isAr ? 'ar' : 'en'])}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-border/60">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {isAr ? 'سعر الباقة' : tx('Bundle price')}
                      </span>
                      <div className="flex items-baseline gap-2" dir="ltr">
                        <span className="font-editorial-bold text-2xl text-gold-hi tabular-nums">
                          {fmt(bundleTotal)} SAR
                        </span>
                        <span className="text-xs text-muted-foreground line-through tabular-nums">
                          {fmt(compareAt)} SAR
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddBundle(bundle)}
                      className="inline-flex items-center justify-center gap-2 h-11 w-full rounded-xl bg-gradient-to-br from-gold-hi to-gold-lo text-dark font-bold text-xs sm:text-sm hover:-translate-y-0.5 transition-all"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden />
                      <span>{isAr ? 'أضف الباقة للسلة' : tx('Add Bundle to Cart')}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Part 2: 3-Step Interactive Charcoal Finder Quiz */}
        <div className="rounded-3xl border border-gold/30 bg-card p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-gold-hi">
                <Compass className="w-4 h-4" aria-hidden />
                <span>{isAr ? 'مستشار اختيار الفحم السريع' : tx('Quick Charcoal Finder')}</span>
              </div>
              <h2 className="font-editorial-bold text-2xl sm:text-3xl text-foreground">
                {isAr ? 'غير متأكد أي نوع فحم يناسبك؟' : tx('Not sure which charcoal fits best?')}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? 'أجب على 3 أسئلة سريعة لنرشح لك الدرجة المثالية والعبوة الأنسب من فحم النخلة خلال 15 ثانية.'
                  : tx('Answer 3 quick questions and get an instant grade and pack recommendation tailored to your exact use.')}
              </p>

              {/* Step indicator */}
              <div className="flex items-center gap-2 pt-2">
                {[1, 2, 3].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStep(s as 1 | 2 | 3)}
                    className={`h-2 flex-1 rounded-full transition-all ${
                      step >= s ? 'bg-gold' : 'bg-border'
                    }`}
                    aria-label={isAr ? `الخطوة ${s}` : tx`Step ${s}`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {step === 4
                    ? isAr ? 'التوصية جاهزة' : tx('Recommendation Ready')
                    : isAr ? `الخطوة ${step} من 3` : tx`Step ${step} of 3`}
                </span>
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-gold-hi hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden />
                    <span>{isAr ? 'إعادة الاختيار' : tx('Start over')}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-foreground">
                    {isAr ? '1. ما هو استخدامك الأساسي للفحم؟' : tx('1. What is your primary use?')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        { id: 'bbq', ar: 'شواء ورحلات وكشتات', en: 'Outdoor BBQ & Trips', subAr: 'حرارة عالية وثابتة', subEn: 'High steady heat' },
                        { id: 'shisha', ar: 'معسل وشيشة', en: 'Hookah & Shisha', subAr: 'مكعبات جوز هند بلا رائحة', subEn: 'Odorless coconut cubes' },
                        { id: 'incense', ar: 'بخور وعود ومجالس', en: 'Incense & Oud', subAr: 'اشتعال فوري خلال ثوانٍ', subEn: 'Instant ignition discs' },
                        { id: 'commercial', ar: 'مطعم أو مقهى تجاري', en: 'Restaurant or Lounge', subAr: 'توريد كراتين وأطول احتراق', subEn: 'Bulk cartons & 4+ hr burn' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setGoal(opt.id);
                          setStep(2);
                        }}
                        className={`text-start min-h-[64px] rounded-2xl border p-4 transition-all ${
                          goal === opt.id
                            ? 'border-gold bg-gold/10 text-foreground'
                            : 'border-border bg-background/60 hover:border-gold/50'
                        }`}
                      >
                        <div className="text-sm font-bold text-foreground">{isAr ? opt.ar : tx(opt.en)}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{isAr ? opt.subAr : tx(opt.subEn)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-foreground">
                    {isAr ? '2. ما حجم استهلاكك المتوقع؟' : tx('2. How often do you use charcoal?')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        { id: 'home', ar: 'استخدام منزلي', en: 'Home / Occasional', subAr: 'عبوات 1–5 كجم', subEn: '1–5 kg packs' },
                        { id: 'weekly', ar: 'جلسات أسبوعية', en: 'Weekly Gatherings', subAr: 'كراتين توفير', subEn: 'Value cartons' },
                        { id: 'commercial', ar: 'تشغيل تجاري يومي', en: 'Daily Commercial', subAr: 'شرائح الجملة والمطاعم', subEn: 'Wholesale HoReCa tiers' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setVolume(opt.id);
                          setStep(3);
                        }}
                        className={`text-start min-h-[68px] rounded-2xl border p-4 transition-all ${
                          volume === opt.id
                            ? 'border-gold bg-gold/10 text-foreground'
                            : 'border-border bg-background/60 hover:border-gold/50'
                        }`}
                      >
                        <div className="text-sm font-bold text-foreground">{isAr ? opt.ar : tx(opt.en)}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{isAr ? opt.subAr : tx(opt.subEn)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-foreground">
                    {isAr ? '3. ما الميزة الأهم بالنسبة لك؟' : tx('3. What matters most to you?')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        { id: 'long_burn', ar: 'أطول مدة احتراق ممكنة', en: 'Longest possible burn time' },
                        { id: 'odorless', ar: 'بدون رائحة ورماد أبيض منخفض', en: 'Zero odor & minimal white ash' },
                        { id: 'max_heat', ar: 'أعلى درجة حرارة للشواء', en: 'Highest heat for grilling' },
                        { id: 'quick_light', ar: 'اشتعال فوري وسريع', en: 'Instant quick ignition' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPriority(opt.id);
                          setStep(4);
                        }}
                        className={`text-start min-h-[56px] rounded-2xl border p-4 transition-all ${
                          priority === opt.id
                            ? 'border-gold bg-gold/10 text-foreground'
                            : 'border-border bg-background/60 hover:border-gold/50'
                        }`}
                      >
                        <div className="text-sm font-bold text-foreground">{isAr ? opt.ar : tx(opt.en)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && recProduct && (
                <div className="rounded-2xl border border-gold/40 bg-background/70 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-border bg-dark shrink-0">
                        <img
                          src={recProduct.image}
                          alt={isAr ? recProduct.nameAr : tx(recProduct.nameEn)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gold-hi">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden />
                          {isAr ? 'الاختيار الأنسب لك' : tx('Your Best Match')}
                        </span>
                        <h3 className="font-editorial-bold text-lg sm:text-xl text-foreground">
                          {isAr ? recProduct.nameAr : tx(recProduct.nameEn)}
                        </h3>
                      </div>
                    </div>
                    <div className="text-end" dir="ltr">
                      <div className="font-editorial-bold text-2xl text-gold-hi tabular-nums">
                        {fmt(recTotal)} SAR
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {recommendation.qty} {tx(UNIT_LABELS[recommendation.unit][isAr ? 'ar' : 'en'])}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {isAr ? recommendation.reasonAr : tx(recommendation.reasonEn)}
                  </p>

                  <div className="flex flex-wrap gap-3 text-xs font-semibold text-foreground/85" dir="ltr">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1">
                      <Flame className="w-3.5 h-3.5 text-gold-hi" /> {recProduct.specs.heat}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1">
                      <Package className="w-3.5 h-3.5 text-gold-hi" /> {isAr ? 'الاحتراق' : tx('Burn')} {tx(recProduct.specs.burn)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1">
                      {isAr ? 'الرماد' : tx('Ash')} {recProduct.specs.ash}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleAddQuizPick}
                      className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-gradient-to-br from-gold-hi to-gold-lo text-dark font-bold text-xs sm:text-sm"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden />
                      <span>
                        {isAr
                          ? `أضف ${recommendation.qty} ${UNIT_LABELS[recommendation.unit].ar} للسلة`
                          : tx`Add ${recommendation.qty} ${UNIT_LABELS[recommendation.unit].en} to Cart`}
                      </span>
                    </button>
                    <Link
                      to={`/products/${recProduct.slug}`}
                      className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border border-gold/40 text-gold-hi hover:bg-gold/10 text-xs sm:text-sm font-semibold"
                    >
                      <span>{isAr ? 'عرض التفاصيل والمواصفات' : tx('View Details')}</span>
                      <Arrow className="w-3.5 h-3.5" aria-hidden />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
