import { useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  Flame,
  Hotel,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { toast } from 'sonner';
import { getProduct } from '@/data/products';
import { bestPrice, getVolumeDiscount, VAT_RATE } from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';
import { waLink } from '@/lib/brand';
import { ScrollReveal } from '@/components/ScrollReveal';
import { numberLocale, tx } from '@/i18n/tx';

type VenueId = 'grill' | 'shisha' | 'hotel' | 'events';

type VenueProfile = {
  id: VenueId;
  icon: typeof Flame;
  titleAr: string;
  titleEn: string;
  stationLabelAr: string;
  stationLabelEn: string;
  kgPerStationPerDay: number;
  defaultStations: number;
  maxStations: number;
  productSlug: string;
  rationaleAr: string;
  rationaleEn: string;
};

const VENUES: VenueProfile[] = [
  {
    id: 'grill',
    icon: UtensilsCrossed,
    titleAr: 'مطعم مشاوي ومطبخ فحم',
    titleEn: 'Grill Restaurant & Kitchen',
    stationLabelAr: 'عدد الشوايات / المناقل النشطة',
    stationLabelEn: 'Active Grills / Fire Stations',
    kgPerStationPerDay: 14,
    defaultStations: 3,
    maxStations: 20,
    productSlug: 'compressed',
    rationaleAr: 'فحم المطاعم المضغوط يمنح حرارة +750°C وثباتاً يتجاوز 4 ساعات دون تطاير شرر.',
    rationaleEn: 'Commercial high-density charcoal holds 750°C+ for 4+ hours with zero sparks.',
  },
  {
    id: 'shisha',
    icon: Sparkles,
    titleAr: 'مقهى شيشة ولاونج',
    titleEn: 'Shisha Lounge & Café',
    stationLabelAr: 'متوسط عدد الطاولات / الجلسات يومياً',
    stationLabelEn: 'Average Daily Tables / Sessions',
    kgPerStationPerDay: 0.45,
    defaultStations: 35,
    maxStations: 150,
    productSlug: 'hookah',
    rationaleAr: 'مكعبات جوز الهند الطبيعي 100% تحافظ على النكهة الأصلية بأقل من 1.5% رماد أبيض.',
    rationaleEn: '100% natural coconut cubes preserve pure flavor with <1.5% white ash.',
  },
  {
    id: 'hotel',
    icon: Hotel,
    titleAr: 'فندق وتموين ضيافة',
    titleEn: 'Hotel & Catering',
    stationLabelAr: 'عدد نقاط الطهي والضيافة',
    stationLabelEn: 'Cooking & Hospitality Stations',
    kgPerStationPerDay: 12,
    defaultStations: 4,
    maxStations: 25,
    productSlug: 'coconut',
    rationaleAr: 'فحم جوز الهند الأصلي متعدد الاستخدامات مثالي للطهي البطيء والضيافة الراقية بلا رائحة.',
    rationaleEn: 'All-purpose natural coconut charcoal — odorless heat for fine catering & slow cooking.',
  },
  {
    id: 'events',
    icon: Building2,
    titleAr: 'استراحات وفعاليات',
    titleEn: 'Resorts & Events',
    stationLabelAr: 'عدد الجلسات / حفلات الشواء',
    stationLabelEn: 'Event Grills / Gatherings',
    kgPerStationPerDay: 8,
    defaultStations: 5,
    maxStations: 30,
    productSlug: 'bbq',
    rationaleAr: 'فحم الشواء والرحلات يمنح حرارة متساوية +3 ساعات دون لهب مفاجئ أو روائح مزعجة.',
    rationaleEn: 'Steady 3+ hour outdoor BBQ heat with no sudden flare-ups or off-odors.',
  },
];

const OPERATING_DAYS = [15, 22, 26, 30];
const KG_PER_CARTON = 10;

export default function RestaurantConsumptionCalculator({ isAr }: { isAr: boolean }) {
  const { add, setOpen } = useCart();
  const [venueId, setVenueId] = useState<VenueId>('grill');
  const [stations, setStations] = useState<number>(VENUES[0].defaultStations);
  const [daysPerMonth, setDaysPerMonth] = useState<number>(26);

  const venue = useMemo(() => VENUES.find((v) => v.id === venueId) ?? VENUES[0], [venueId]);
  const product = useMemo(() => getProduct(venue.productSlug), [venue.productSlug]);

  const handleSelectVenue = (next: VenueProfile) => {
    setVenueId(next.id);
    setStations(next.defaultStations);
  };

  const dailyKg = Math.max(1, Math.round(stations * venue.kgPerStationPerDay));
  const monthlyKg = dailyKg * daysPerMonth;
  const monthlyCartons = Math.max(1, Math.ceil(monthlyKg / KG_PER_CARTON));

  const baseCartonPrice = bestPrice(venue.productSlug, 1, 'carton');
  const tierCartonPrice = bestPrice(venue.productSlug, monthlyCartons, 'carton');
  const volumeDiscount = getVolumeDiscount('carton', monthlyCartons);
  const netCartonPrice = Math.round(tierCartonPrice * (1 - volumeDiscount.rate) * 100) / 100;

  const grossSubtotal = baseCartonPrice * monthlyCartons;
  const netSubtotal = Math.round(netCartonPrice * monthlyCartons * 100) / 100;
  const monthlySavings = Math.max(0, Math.round((grossSubtotal - netSubtotal) * 100) / 100);
  const savingsPct = grossSubtotal > 0 ? Math.round((monthlySavings / grossSubtotal) * 100) : 0;
  const vat = Math.round(netSubtotal * VAT_RATE * 100) / 100;
  const monthlyTotal = Math.round((netSubtotal + vat) * 100) / 100;

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 0 }).format(n);

  const productName = product ? (isAr ? product.nameAr : tx(product.nameEn)) : venue.productSlug;

  const handleAddSupplyToCart = () => {
    add({
      slug: venue.productSlug,
      nameAr: product?.nameAr ?? productName,
      nameEn: product?.nameEn ?? productName,
      image: product?.image,
      unit: 'carton',
      qty: monthlyCartons,
    });
    setOpen(true);
    toast.success(
      isAr
        ? `تمت إضافة توريد الشهر (${monthlyCartons} كرتون) إلى السلة`
        : tx`Added monthly supply (${monthlyCartons} cartons) to cart`,
    );
  };

  const contractWaMsg = isAr
    ? `مرحباً فريق توريد الجملة في فحم النخلة،\nأرغب بطلب عقد توريد شهري:\n• النشاط: ${venue.titleAr}\n• التشغيل: ${stations} وحدة × ${daysPerMonth} يوم/شهر\n• الاستهلاك التقديري: ${fmt(monthlyKg)} كجم (${fmt(monthlyCartons)} كرتون)\n• المنتج المقترح: ${productName}\n• التكلفة التقديرية (شامل الضريبة): ${fmt(monthlyTotal)} ر.س`
    : `Hello Palm Charcoal Wholesale Team,\nI'd like a monthly supply contract:\n• Venue: ${venue.titleEn}\n• Operation: ${stations} stations × ${daysPerMonth} days/mo\n• Estimated consumption: ${fmt(monthlyKg)} kg (${fmt(monthlyCartons)} cartons)\n• Recommended product: ${productName}\n• Estimated monthly total (incl. VAT): SAR ${fmt(monthlyTotal)}`;

  return (
    <section
      id="consumption-calculator"
      className="section border-t border-luxe/60"
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? 'حاسبة استهلاك المطاعم والمقاهي' : tx('Restaurant & Café Consumption Calculator')}
    >
      <div className="container">
        <ScrollReveal>
          <div className="max-w-3xl mb-10">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.26em] text-gold-ink mb-3">
              <Calculator className="w-4 h-4" aria-hidden />
              <span>{isAr ? 'أداة تخطيط التوريد الشهري' : tx('Monthly Supply Planner')}</span>
            </div>
            <h2 className={`text-3xl md:text-4xl text-foreground ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
              {isAr ? 'حاسبة استهلاك المطاعم والمقاهي' : tx('Restaurant & Café Monthly Consumption Calculator')}
            </h2>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              {isAr
                ? 'حدّد نوع نشاطك وعدد الشوايات أو الطاولات وأيام التشغيل لتحصل فوراً على الكمية الشهرية المناسبة، والمنتج الأنسب، وتكلفة التوريد بخصم الجملة.'
                : tx('Select your venue type, active stations, and operating days to estimate monthly charcoal volume, recommended grade, and wholesale contract pricing.')}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Inputs */}
          <div className="lg:col-span-7 space-y-6 rounded-3xl border border-luxe-strong bg-surface p-6 sm:p-8">
            {/* Venue Type */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink mb-3">
                {isAr ? '1. اختر نوع النشاط التجاري' : tx('1. Choose Business Type')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VENUES.map((v) => {
                  const Icon = v.icon;
                  const active = v.id === venue.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVenue(v)}
                      aria-pressed={active}
                      className={`min-h-[60px] text-start p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                        active
                          ? 'border-gold bg-gold/10 text-foreground ring-1 ring-gold/35'
                          : 'border-luxe bg-background/40 text-muted-foreground hover:border-luxe-strong hover:text-foreground'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                          active ? 'bg-gold/20 text-gold-hi' : 'bg-card text-muted-foreground'
                        }`}
                      >
                        <Icon className="w-5 h-5" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{isAr ? v.titleAr : tx(v.titleEn)}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {isAr
                            ? `~${v.kgPerStationPerDay} كجم / يومياً للوحدة`
                            : tx`~${v.kgPerStationPerDay} kg / station / day`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Stations Slider + Stepper */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <label htmlFor="venue-stations" className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
                  {isAr ? `2. ${venue.stationLabelAr}` : `2. ${tx(venue.stationLabelEn)}`}
                </label>
                <span className="text-lg font-bold text-gold-hi tabular-nums">{stations}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStations((s) => Math.max(1, s - (venue.id === 'shisha' ? 5 : 1)))}
                  aria-label={isAr ? 'إنقاص العدد' : tx('Decrease count')}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-luxe bg-background/60 hover:border-gold"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="venue-stations"
                  type="range"
                  min={1}
                  max={venue.maxStations}
                  step={1}
                  value={stations}
                  onChange={(e) => setStations(Number(e.target.value))}
                  className="w-full accent-gold"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() =>
                    setStations((s) => Math.min(venue.maxStations, s + (venue.id === 'shisha' ? 5 : 1)))
                  }
                  aria-label={isAr ? 'زيادة العدد' : tx('Increase count')}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-luxe bg-background/60 hover:border-gold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Operating Days */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink mb-3">
                {isAr ? '3. أيام التشغيل شهرياً' : tx('3. Operating Days per Month')}
              </span>
              <div className="grid grid-cols-4 gap-2.5">
                {OPERATING_DAYS.map((d) => {
                  const active = daysPerMonth === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysPerMonth(d)}
                      aria-pressed={active}
                      className={`h-11 rounded-xl border text-sm font-bold tabular-nums transition ${
                        active
                          ? 'border-gold bg-gold/15 text-gold-hi'
                          : 'border-luxe bg-background/40 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {d} {isAr ? 'يوم' : tx('d')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recommendation Callout */}
            <div className="rounded-2xl border border-gold/25 bg-gold/5 p-4 flex items-start gap-3">
              <Flame className="w-5 h-5 text-gold-hi shrink-0 mt-0.5" aria-hidden />
              <div className="space-y-1 text-sm">
                <div className="font-bold text-foreground">
                  {isAr ? `المنتج الأنسب لك: ${productName}` : tx`Recommended: ${productName}`}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr ? venue.rationaleAr : tx(venue.rationaleEn)}
                </p>
                {product?.specs && (
                  <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-semibold text-gold-hi" dir="ltr">
                    <span>{isAr ? "الاحتراق" : tx("Burn")} {tx(product.specs.burn)}</span>
                    <span>· {isAr ? "الحرارة" : tx("Heat")} {tx(product.specs.heat)}</span>
                    <span>· {isAr ? "الرماد" : tx("Ash")} {tx(product.specs.ash)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Results & Direct Actions */}
          <div className="lg:col-span-5 rounded-3xl border border-gold/35 bg-surface p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-[0.26em] text-gold-ink">
                {isAr ? 'تقدير التوريد الشهري' : tx('Monthly Supply Estimate')}
              </span>
              {savingsPct > 0 && (
                <span className="rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 text-xs font-bold text-gold-hi">
                  {isAr ? `خصم ${savingsPct}%` : tx`${savingsPct}% Off`}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-luxe bg-background/50 p-4">
                <div className="text-xs text-muted-foreground">{isAr ? 'الاستهلاك الشهري' : tx('Monthly Volume')}</div>
                <div className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                  {fmt(monthlyKg)} <span className="text-xs font-normal text-muted-foreground">{isAr ? 'كجم' : tx('kg')}</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {isAr ? `~${fmt(dailyKg)} كجم يومياً` : tx`~${fmt(dailyKg)} kg / day`}
                </div>
              </div>
              <div className="rounded-2xl border border-luxe bg-background/50 p-4">
                <div className="text-xs text-muted-foreground">{isAr ? 'عدد الكراتين (10 كجم)' : tx('Cartons (10 kg)')}</div>
                <div className="mt-1 text-2xl font-bold text-gold-hi tabular-nums">
                  {fmt(monthlyCartons)} <span className="text-xs font-normal text-muted-foreground">{isAr ? 'كرتون' : tx('ctns')}</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {isAr ? volumeDiscount.labelAr : tx(volumeDiscount.labelEn)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-luxe bg-background/50 p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{isAr ? 'سعر الكرتون الصافي' : tx('Net price / carton')}</span>
                <span className="font-bold tabular-nums" dir="ltr">
                  {fmt(netCartonPrice)} SAR
                </span>
              </div>
              {monthlySavings > 0 && (
                <div className="flex items-center justify-between text-emerald-400">
                  <span>{isAr ? 'توفير الجملة الشهري' : tx('Monthly bulk savings')}</span>
                  <span className="font-bold tabular-nums" dir="ltr">
                    -{fmt(monthlySavings)} SAR
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : tx('VAT (15%)')}</span>
                <span className="tabular-nums" dir="ltr">{fmt(vat)} SAR</span>
              </div>
              <div className="pt-2.5 border-t border-luxe flex items-baseline justify-between">
                <span className="font-semibold text-foreground">{isAr ? 'الإجمالي الشهري' : tx('Monthly Total')}</span>
                <span className="text-3xl font-bold text-gold-hi tabular-nums" dir="ltr">
                  {fmt(monthlyTotal)} <span className="text-sm font-normal text-muted-foreground">SAR</span>
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleAddSupplyToCart}
                className="btn-gold w-full justify-center min-h-[48px]"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden />
                <span>
                  {isAr
                    ? `أضف توريد الشهر (${fmt(monthlyCartons)} كرتون) للسلة`
                    : tx`Add Monthly Supply (${fmt(monthlyCartons)} Cartons)`}
                </span>
              </button>
              <a
                href={waLink(contractWaMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost-gold w-full justify-center min-h-[48px]"
              >
                <MessageCircle className="w-4 h-4" aria-hidden />
                <span>{isAr ? 'اطلب عقد توريد شهري عبر واتساب' : tx('Request Monthly Contract on WhatsApp')}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
