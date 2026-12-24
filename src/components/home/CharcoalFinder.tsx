import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Flame, ShoppingBag, Sparkles, Timer, UtensilsCrossed, Wind } from 'lucide-react';
import { getProduct } from '@/data/products';
import { availableUnits, bestPrice, UNIT_LABELS } from '@/data/pricing';
import { PRODUCT_PATH } from '@/data/alNakhlaProduct';
import { PRODUCT_SPECS } from '@/data/charcoalSpecs';
import { useCart } from '@/contexts/CartContext';

interface CharcoalSpecProfile {
  slug: 'incense' | 'coconut' | 'hookah' | 'bbq';
  nameAr: string;
  nameEn: string;
  to: string;
  ignitionAr: string;
  ignitionEn: string;
  burnAr: string;
  burnEn: string;
  burnScore: number; // 0-100 visual bar
  ashAr: string;
  ashEn: string;
  ashPurityScore: number; // higher = cleaner / less ash
  carbonAr: string;
  carbonEn: string;
}

const PROFILES: CharcoalSpecProfile[] = [
  {
    slug: 'incense',
    nameAr: 'فحم النخلة للبخور (80 قرصاً)',
    nameEn: 'Al Nakhla Incense (80 Discs)',
    to: PRODUCT_PATH,
    ignitionAr: 'فوري (10–15 ثانية)',
    ignitionEn: 'Instant (10–15s)',
    burnAr: PRODUCT_SPECS.incense.burn.replace('~45 min', '~45 دقيقة'),
    burnEn: PRODUCT_SPECS.incense.burn,
    burnScore: 42,
    ashAr: PRODUCT_SPECS.incense.ash,
    ashEn: PRODUCT_SPECS.incense.ash,
    ashPurityScore: 95,
    carbonAr: PRODUCT_SPECS.incense.carbon,
    carbonEn: PRODUCT_SPECS.incense.carbon,
  },
  {
    slug: 'coconut',
    nameAr: 'فحم جوز الهند الأصلي (1 كجم)',
    nameEn: 'Original Coconut (1 kg)',
    to: '/products/coconut',
    ignitionAr: '7–9 دقائق',
    ignitionEn: '7–9 min',
    burnAr: '2–3 ساعات',
    burnEn: PRODUCT_SPECS.coconut.burn,
    burnScore: 78,
    ashAr: PRODUCT_SPECS.coconut.ash,
    ashEn: PRODUCT_SPECS.coconut.ash,
    ashPurityScore: 96,
    carbonAr: PRODUCT_SPECS.coconut.carbon,
    carbonEn: PRODUCT_SPECS.coconut.carbon,
  },
  {
    slug: 'hookah',
    nameAr: 'فحم المعسل والشيشة',
    nameEn: 'Hookah Charcoal Cubes',
    to: '/products/hookah',
    ignitionAr: '7–10 دقائق',
    ignitionEn: '7–10 min',
    burnAr: '+90 دقيقة',
    burnEn: PRODUCT_SPECS.hookah.burn,
    burnScore: 68,
    ashAr: PRODUCT_SPECS.hookah.ash,
    ashEn: PRODUCT_SPECS.hookah.ash,
    ashPurityScore: 99,
    carbonAr: PRODUCT_SPECS.hookah.carbon,
    carbonEn: PRODUCT_SPECS.hookah.carbon,
  },
  {
    slug: 'bbq',
    nameAr: 'فحم الشواء والرحلات',
    nameEn: 'BBQ & Grilling Charcoal',
    to: '/products/bbq',
    ignitionAr: '12–15 دقيقة',
    ignitionEn: '12–15 min',
    burnAr: '3–4 ساعات',
    burnEn: PRODUCT_SPECS.bbq.burn,
    burnScore: 92,
    ashAr: PRODUCT_SPECS.bbq.ash,
    ashEn: PRODUCT_SPECS.bbq.ash,
    ashPurityScore: 92,
    carbonAr: PRODUCT_SPECS.bbq.carbon,
    carbonEn: PRODUCT_SPECS.bbq.carbon,
  },
];

interface UseCaseOption {
  id: string;
  slug: CharcoalSpecProfile['slug'];
  icon: typeof Flame;
  labelAr: string;
  labelEn: string;
  reasonAr: string;
  reasonEn: string;
}

const USE_CASES: UseCaseOption[] = [
  {
    id: 'oud',
    slug: 'incense',
    icon: Sparkles,
    labelAr: 'للبخور والعود والضيافة',
    labelEn: 'Oud & Incense',
    reasonAr: 'أقراص سريعة الاشتعال خلال ثوانٍ، تمنحك حرارة متوازنة تُبرز عبير العود الطبيعي دون رائحة دخان أو شرر.',
    reasonEn: 'Quick-light discs ignite in seconds with steady heat that preserves pure oud and bukhoor fragrance.',
  },
  {
    id: 'all',
    slug: 'coconut',
    icon: Flame,
    labelAr: 'فحم طبيعي لجميع الأغراض',
    labelEn: 'All-Purpose Natural',
    reasonAr: `مصنوع 100% من قشر جوز الهند الطبيعي برماد ${PRODUCT_SPECS.coconut.ash}؛ ممتاز للبخور والمعسل والشواء والطهي البطيء.`,
    reasonEn: `100% natural coconut shell with ${PRODUCT_SPECS.coconut.ash} ash — ideal for oud, hookah, slow cooking, and grilling.`,
  },
  {
    id: 'hookah',
    slug: 'hookah',
    icon: Wind,
    labelAr: 'لجلسات المعسل والشيشة',
    labelEn: 'Hookah & Shisha',
    reasonAr: 'مكعبات عالية الكثافة تحافظ على النكهة الأصلية طوال الجلسة دون تفتت أو طعم جانبي.',
    reasonEn: 'High-density cubes that preserve authentic flavor throughout the session without cracking.',
  },
  {
    id: 'bbq',
    slug: 'bbq',
    icon: UtensilsCrossed,
    labelAr: 'للشواء والرحلات والمطاعم',
    labelEn: 'BBQ & Restaurants',
    reasonAr: 'جمر قوي وثابت يستمر 4 إلى 5 ساعات متواصلة بحرارة متساوية دون لهب مفاجئ.',
    reasonEn: 'Sustained 4–5 hour glowing embers delivering even grilling heat with zero flare-ups.',
  },
];

export function CharcoalFinder({ ar }: { ar: boolean }) {
  const { add, setOpen } = useCart();
  const [selectedUseId, setSelectedUseId] = useState<string>(USE_CASES[0].id);

  const activeCase = USE_CASES.find((u) => u.id === selectedUseId) ?? USE_CASES[0];
  const matchedProfile = PROFILES.find((p) => p.slug === activeCase.slug) ?? PROFILES[0];
  const catalogProduct = getProduct(matchedProfile.slug);
  const defaultUnit = availableUnits(matchedProfile.slug)[0] ?? 'kg';
  const unitPrice = bestPrice(matchedProfile.slug, 1, defaultUnit);

  return (
    <div className="mt-12 overflow-hidden rounded-brand-lg border border-gold/30 bg-surface shadow-soft">
      <div className="grid lg:grid-cols-12">
        {/* Left: Interactive Recommendation Finder */}
        <div className="border-b border-border/70 p-5 sm:p-7 lg:col-span-6 lg:border-b-0 lg:border-e">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
            {ar ? 'مساعد اختيار الفحم' : 'Charcoal Finder'}
          </p>
          <h3 className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
            {ar ? 'أي نوع يناسب استخدامك؟' : 'Which Charcoal Fits Your Use?'}
          </h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {ar
              ? 'اختر الغرض لنرشّح لك النوع المثالي ونقارن مدة الاشتعال ونسبة الرماد.'
              : 'Pick your primary use to see our recommended line and compare burn time and ash.'}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {USE_CASES.map((u) => {
              const Icon = u.icon;
              const active = u.id === selectedUseId;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUseId(u.id)}
                  aria-pressed={active}
                  className={`flex items-center gap-2 rounded-brand-sm border px-3 py-2.5 text-start text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'border-gold bg-gold/15 text-foreground'
                      : 'border-border bg-background text-muted-foreground hover:border-gold/50 hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden />
                  <span>{ar ? u.labelAr : u.labelEn}</span>
                </button>
              );
            })}
          </div>

          {/* Recommended Product Card */}
          <div className="mt-5 rounded-brand-md border border-gold/35 bg-background p-4">
            <div className="flex items-start gap-3.5">
              {catalogProduct?.image && (
                <img
                  src={catalogProduct.image}
                  alt={ar ? matchedProfile.nameAr : matchedProfile.nameEn}
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-20 shrink-0 rounded-brand-sm border border-border/60 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-ink">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                  {ar ? 'الترشيح الأمثل لك' : 'Best Match'}
                </span>
                <h4 className="mt-0.5 text-base font-bold text-foreground sm:text-lg">
                  {ar ? matchedProfile.nameAr : matchedProfile.nameEn}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {ar ? activeCase.reasonAr : activeCase.reasonEn}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-y border-border/60 py-3 text-center">
              <div>
                <p className="text-[11px] text-muted-foreground">{ar ? 'الإشعال' : 'Ignition'}</p>
                <p className="mt-0.5 text-xs font-bold text-foreground">
                  {ar ? matchedProfile.ignitionAr : matchedProfile.ignitionEn}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">{ar ? 'الاحتراق' : 'Burn time'}</p>
                <p className="mt-0.5 text-xs font-bold text-foreground">
                  {ar ? matchedProfile.burnAr : matchedProfile.burnEn}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">{ar ? 'الرماد' : 'Ash'}</p>
                <p className="mt-0.5 text-xs font-bold tabular-nums text-gold-ink" dir="ltr">
                  {ar ? matchedProfile.ashAr : matchedProfile.ashEn}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  add({
                    slug: matchedProfile.slug,
                    nameAr: matchedProfile.nameAr,
                    nameEn: matchedProfile.nameEn,
                    image: catalogProduct?.image,
                    unit: defaultUnit,
                    qty: 1,
                  });
                  setOpen(true);
                }}
                className="btn-gold !min-h-10 flex-1 !px-4 !py-2 text-xs sm:text-sm"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden />
                {ar
                  ? `أضف للسلة · ${unitPrice} ر.س / ${UNIT_LABELS[defaultUnit].ar}`
                  : `Add to Cart · ${unitPrice} SAR / ${UNIT_LABELS[defaultUnit].en}`}
              </button>
              <Link to={matchedProfile.to} className="btn-ghost-gold !min-h-10 !px-3.5 !py-2 text-xs sm:text-sm">
                {ar ? 'التفاصيل' : 'Details'}
                <ArrowLeft className="h-3.5 w-3.5 ltr:rotate-180" aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Visual Comparison Bars across all 4 Charcoal Lines */}
        <div className="p-5 sm:p-7 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
                {ar ? 'مقارنة مخبرية سريعة' : 'Lab Performance Comparison'}
              </p>
              <h3 className="mt-1 text-lg font-bold text-foreground sm:text-xl">
                {ar ? 'مدة الاشتعال ونقاء الجمر' : 'Burn Duration & Ash Purity'}
              </h3>
            </div>
            <Timer className="h-5 w-5 text-gold-ink" aria-hidden />
          </div>

          <ul className="mt-5 space-y-3.5">
            {PROFILES.map((item) => {
              const highlighted = item.slug === matchedProfile.slug;
              return (
                <li
                  key={item.slug}
                  className={`rounded-brand-md border p-3.5 transition ${
                    highlighted
                      ? 'border-gold bg-gold/10'
                      : 'border-border/70 bg-background/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {ar ? item.nameAr : item.nameEn}
                    </span>
                    <span className="text-[11px] font-semibold text-gold-ink">
                      {ar ? `كربون ثابت ${item.carbonAr}` : `${item.carbonEn} fixed carbon`}
                    </span>
                  </div>

                  {/* Burn time bar */}
                  <div className="mt-2.5">
                    <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                      <span>{ar ? 'مدة الاشتعال' : 'Burn duration'}</span>
                      <span className="font-semibold text-foreground">
                        {ar ? item.burnAr : item.burnEn}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gold transition-all duration-500"
                        style={{ width: `${item.burnScore}%` }}
                      />
                    </div>
                  </div>

                  {/* Low-ash purity bar */}
                  <div className="mt-2">
                    <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                      <span>{ar ? 'نقاء الجمر (رماد أقل)' : 'Low-ash purity'}</span>
                      <span className="font-semibold tabular-nums text-foreground" dir="ltr">
                        {ar ? `رماد ${item.ashAr}` : `${item.ashEn} ash`}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${item.ashPurityScore}%` }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
