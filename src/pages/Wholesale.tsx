import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, MessageCircle, Check, Printer, Flame } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHero } from '@/components/PageHero';
import { ScrollReveal } from '@/components/ScrollReveal';
import WholesaleSampleSection from '@/components/wholesale/WholesaleSampleSection';
import RestaurantConsumptionCalculator from '@/components/wholesale/RestaurantConsumptionCalculator';
import PrintableQuoteModal from '@/components/wholesale/PrintableQuoteModal';
import { waLinkProps, WHATSAPP_NUMBER } from '@/lib/brand';
import { numberLocale, tx } from '@/i18n/tx';

type TierKey = 'restaurant' | 'lounge' | 'distributor' | 'container';

const TIERS: {
  key: TierKey;
  name: { ar: string; en: string };
  minKg: number;
  pricePerKg: number; // SAR
  perks: { ar: string; en: string }[];
  featured?: boolean;
}[] = [
  {
    key: 'restaurant',
    name: { ar: 'باقة المطاعم', en: 'Restaurant Pack' },
    minKg: 250,
    pricePerKg: 9.5,
    perks: [
      { ar: 'توصيل أسبوعي منتظم', en: 'Weekly scheduled delivery' },
      { ar: 'فحم شواء ثابت الحرارة', en: 'Consistent-heat BBQ charcoal' },
      { ar: 'فوترة ضريبية معتمدة', en: 'ZATCA-compliant invoicing' },
    ],
  },
  {
    key: 'lounge',
    name: { ar: 'باقة المقاهي', en: 'Lounge Pack' },
    minKg: 500,
    pricePerKg: 8.75,
    featured: true,
    perks: [
      { ar: 'فحم جوز الهند بدون روائح', en: 'Odorless coconut charcoal' },
      { ar: 'تعبئة مخصصة بالعلامة', en: 'Custom branded packaging' },
      { ar: 'مدير حساب مخصص', en: 'Dedicated account manager' },
    ],
  },
  {
    key: 'distributor',
    name: { ar: 'الموزّعون', en: 'Distributor' },
    minKg: 2000,
    pricePerKg: 7.5,
    perks: [
      { ar: 'أسعار مرنة حسب الحجم', en: 'Volume-based flex pricing' },
      { ar: 'دعم تسويقي وشعارات مشتركة', en: 'Co-marketing & assets' },
      { ar: 'أولوية في التوريد', en: 'Priority supply allocation' },
    ],
  },
  {
    key: 'container',
    name: { ar: 'حاوية تصدير', en: 'Export Container' },
    minKg: 20000,
    pricePerKg: 6.25,
    perks: [
      { ar: 'شحن FOB / CIF', en: 'FOB / CIF shipping' },
      { ar: 'شهادة منشأ', en: 'Certificate of origin' },
      { ar: 'جدولة إنتاج مسبقة', en: 'Pre-scheduled production' },
    ],
  },
];

export default function Wholesale() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const [tierIdx, setTierIdx] = useState(1);
  const tier = TIERS[tierIdx];
  const [qty, setQty] = useState(tier.minKg);
  const [printOpen, setPrintOpen] = useState(false);

  // Keep qty ≥ minKg when switching tier
  const effectiveQty = Math.max(qty, tier.minKg);
  const total = useMemo(() => effectiveQty * tier.pricePerKg, [effectiveQty, tier]);
  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 0 }).format(n);

  const waMsg = encodeURIComponent(
    isAr
      ? `مرحبًا فحم النخلة، أرغب بعرض سعر:\n• الباقة: ${tier.name.ar}\n• الكمية: ${fmt(effectiveQty)} كجم\n• السعر التقديري: ${fmt(total)} ر.س`
      : `Hello Palm Charcoal, I'd like a quote:\n• Package: ${tier.name.en}\n• Quantity: ${fmt(effectiveQty)} kg\n• Estimated: SAR ${fmt(total)}`
  );

  return (
    <>
      <SEO
        title={isAr ? 'الجملة والتسعير — فحم النخلة' : tx('Wholesale & Pricing — Palm Charcoal')}
        description={
          isAr
            ? 'باقات جملة ديناميكية للمطاعم والمقاهي والموزّعين والتصدير مع تسعير فوري وطلب عرض سعر.'
            : tx('Dynamic wholesale packages for restaurants, lounges, distributors and export — instant pricing and quote request.')
        }
        path="/wholesale"
      />
      <PageHero
        number={8}
        eyebrow={t('wholesale.eyebrow')}
        title={t('wholesale.title')}
        subtitle={t('wholesale.subtitle')}
      />

      {/* Dynamic pricing configurator */}
      <section className="section" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Tier cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {TIERS.map((tr, i) => {
              const active = i === tierIdx;
              return (
                <ScrollReveal key={tr.key} delay={i * 60}>
                  <button
                    type="button"
                    onClick={() => {
                      setTierIdx(i);
                      setQty(tr.minKg);
                    }}
                    aria-pressed={active}
                    className={`group relative h-full w-full text-start p-6 rounded-2xl border transition-all duration-500 focus-visible:ring-2 focus-visible:ring-gold ${
                      active
                        ? 'border-gold bg-gold/5 shadow-[0_0_0_1px_hsl(46_90%_50%/0.4)]'
                        : 'border-luxe hover:border-luxe-strong bg-surface'
                    }`}
                  >
                    {tr.featured && (
                      <span className={`absolute top-4 ${isAr ? 'start-4' : 'end-4'} text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded-full bg-gold/15 text-gold-hi border border-gold/30`}>
                        {isAr ? 'الأكثر طلبًا' : tx('Most popular')}
                      </span>
                    )}
                    <div className="text-xs uppercase tracking-[0.3em] text-gold-ink mb-4">
                      0{i + 1}
                    </div>
                    <h3 className={`text-xl md:text-2xl mb-1 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                      {isAr ? tr.name.ar : tx(tr.name.en)}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {isAr ? `من ${fmt(tr.minKg)} كجم` : tx`From ${fmt(tr.minKg)} kg`}
                    </p>
                    <p className={`text-2xl text-gold-hi mb-4 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                      {fmt(tr.pricePerKg)} <span className="text-sm text-muted-foreground">{isAr ? 'ر.س / كجم' : tx('SAR / kg')}</span>
                    </p>
                    <ul className="space-y-2">
                      {tr.perks.map((p, j) => (
                        <li key={j} className="flex items-start gap-2 text-sm text-foreground/75">
                          <Check className="w-4 h-4 text-gold-ink shrink-0 mt-0.5" />
                          <span className={isAr ? 'font-arabic' : ''}>{isAr ? p.ar : tx(p.en)}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                </ScrollReveal>
              );
            })}
          </div>

          {/* Configurator */}
          <ScrollReveal delay={120} className="lg:col-span-5">
            <div className="sticky top-28 p-8 rounded-3xl border-luxe-strong bg-surface">
              <div className="text-xs uppercase tracking-[0.3em] text-gold-ink mb-2">
                {isAr ? 'التسعير الفوري' : tx('Live pricing')}
              </div>
              <h3 className={`text-2xl mb-6 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                {isAr ? tier.name.ar : tx(tier.name.en)}
              </h3>

              <label htmlFor="qty" className="block text-sm text-foreground/70 mb-2">
                {isAr ? `الكمية (كجم) — الحد الأدنى ${fmt(tier.minKg)}` : tx`Quantity (kg) — min ${fmt(tier.minKg)}`}
              </label>
              <input
                id="qty"
                type="range"
                min={tier.minKg}
                max={Math.max(tier.minKg * 10, 25000)}
                step={Math.max(50, Math.round(tier.minKg / 10))}
                value={effectiveQty}
                onChange={(e) => setQty(Number(e.target.value))}
                aria-label={isAr ? 'اختر الكمية بالكيلوجرام' : tx('Choose quantity in kilograms')}
                className="w-full accent-[hsl(46_90%_55%)]"
                dir="ltr"
              />
              <div className="flex items-center justify-between mt-2 text-sm text-muted-foreground">
                <span>{fmt(tier.minKg)}</span>
                <span className="text-gold-hi font-bold">{fmt(effectiveQty)} {isAr ? 'كجم' : tx('kg')}</span>
                <span>{fmt(Math.max(tier.minKg * 10, 25000))}</span>
              </div>

              <div className="my-6 h-px bg-gold/15" />

              <div className="flex items-baseline justify-between">
                <span className="text-sm text-foreground/70">{isAr ? 'السعر التقديري' : tx('Estimated total')}</span>
                <span className={`text-4xl text-gold-hi ${isAr ? 'font-arabic font-bold' : 'font-display font-bold'}`}>
                  {fmt(total)} <span className="text-base text-muted-foreground">{isAr ? 'ر.س' : tx('SAR')}</span>
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {isAr ? '* الأسعار استرشادية وتشمل الفوترة الضريبية. تُحسم الأسعار النهائية في عرض السعر.' : tx('* Indicative prices, VAT included. Final pricing confirmed in the quote.')}
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <a
                  {...waLinkProps(decodeURIComponent(waMsg))}
                  className="btn-gold w-full justify-center"
                  aria-label={
                    WHATSAPP_NUMBER
                      ? (isAr ? 'تواصل عبر واتساب لعرض السعر' : tx('Contact on WhatsApp for a quote'))
                      : (isAr ? 'تواصل لطلب عرض السعر' : tx('Contact us for a quote'))
                  }
                >
                  <MessageCircle className="w-4 h-4" />
                  {WHATSAPP_NUMBER
                    ? (isAr ? 'تواصل واتساب' : tx('WhatsApp us'))
                    : (isAr ? 'تواصل لطلب التسعيرة' : tx('Request quote'))}
                </a>
                <button
                  type="button"
                  onClick={() => setPrintOpen(true)}
                  className="btn-ghost-gold w-full justify-center"
                >
                  <Printer className="w-4 h-4" />
                  {isAr ? 'معاينة وطباعة عرض السعر (PDF)' : tx('Print / Save Quote (PDF)')}
                </button>
                <a
                  href="#sample-request"
                  className="btn-ghost-gold w-full justify-center"
                >
                  <Flame className="w-4 h-4" />
                  {isAr ? 'اطلب عينة تجريبية مجانية' : tx('Request Trial Sample Kit')}
                </a>
                <Link
                  to={`/quote?tier=${tier.key}&qty=${effectiveQty}`}
                  className="text-sm text-muted-foreground hover:text-gold-hi text-center underline-offset-4 hover:underline inline-flex items-center justify-center gap-1 pt-1"
                >
                  {isAr ? 'أو أرسل طلب عرض سعر مخصص' : tx('Or submit a custom quote request')}
                  <Arrow className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <RestaurantConsumptionCalculator isAr={isAr} />

      <WholesaleSampleSection isAr={isAr} />

      <PrintableQuoteModal
        open={printOpen}
        onOpenChange={setPrintOpen}
        isAr={isAr}
        tierName={isAr ? tier.name.ar : tx(tier.name.en)}
        quantityKg={effectiveQty}
        pricePerKg={tier.pricePerKg}
        perks={tier.perks.map((p) => (isAr ? p.ar : tx(p.en)))}
      />
    </>
  );
}
