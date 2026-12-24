import { useMemo, useState } from 'react';
import { Calculator, Container, MessageCircle, Percent, ShoppingBag, ArrowDownRight } from 'lucide-react';
import { availableUnits, bestPrice, getVolumeDiscount, UNIT_LABELS, VAT_RATE } from '@/data/pricing';
import { getProduct } from '@/data/products';
import { useCart } from '@/contexts/CartContext';
import { waLinkProps, WHATSAPP_NUMBER } from '@/lib/brand';
import { toast } from 'sonner';
import { numberLocale, tx } from '@/i18n/tx';

interface WholesaleProductOption {
  slug: string;
  ar: string;
  en: string;
  formProductName: string;
  cartonsPerTon: number;
}

const WHOLESALE_PRODUCTS: WholesaleProductOption[] = [
  { slug: 'coconut', ar: 'فحم جوز الهند الأصلي', en: 'Original Coconut Charcoal', formProductName: 'فحم جوز الهند', cartonsPerTon: 100 },
  { slug: 'incense', ar: 'فحم البخور (80 قرصاً)', en: 'Incense Charcoal (80 Discs)', formProductName: 'فحم البخور', cartonsPerTon: 160 },
  { slug: 'hookah', ar: 'فحم المعسل والشيشة', en: 'Hookah Charcoal Cubes', formProductName: 'فحم المعسل', cartonsPerTon: 100 },
  { slug: 'bbq', ar: 'فحم الشواء والرحلات', en: 'BBQ & Restaurant Charcoal', formProductName: 'فحم الشواء', cartonsPerTon: 100 },
  { slug: 'export', ar: 'تصدير حاويات (درجة أولى)', en: 'Export Container Grade', formProductName: 'تشكيلة منتجات', cartonsPerTon: 100 },
];

const CARTON_PRESETS = [
  { qty: 10, ar: '10 كرتون', en: '10 ctns' },
  { qty: 25, ar: '25 كرتون (-5%)', en: '25 ctns (-5%)' },
  { qty: 50, ar: '50 كرتون (-10%)', en: '50 ctns (-10%)' },
  { qty: 100, ar: '100 كرتون (-15%)', en: '100 ctns (-15%)' },
] as const;

const TON_PRESETS = [
  { qty: 1, ar: '1 طن', en: '1 ton' },
  { qty: 5, ar: '5 طن (-5%)', en: '5 tons (-5%)' },
  { qty: 12, ar: '12 طن · حاوية 20 قدم', en: '12t · 20ft container' },
  { qty: 24, ar: '24 طن · حاوية 40 قدم', en: '24t · 40ft container' },
] as const;

export interface WholesaleCalculatorProps {
  ar: boolean;
  onApplyToForm?: (payload: { product: string; quantity: string; unit: string; isExport: boolean }) => void;
}

export function WholesaleCalculator({ ar, onApplyToForm }: WholesaleCalculatorProps) {
  const { add, setOpen } = useCart();
  const [slug, setSlug] = useState<string>('coconut');
  const [unit, setUnit] = useState<'carton' | 'ton'>('carton');
  const [qty, setQty] = useState<number>(25);
  const [isExport, setIsExport] = useState<boolean>(false);

  const selectedProduct = WHOLESALE_PRODUCTS.find((p) => p.slug === slug) ?? WHOLESALE_PRODUCTS[0];
  const supportsCarton = availableUnits(slug).includes('carton');
  const effectiveUnit: 'carton' | 'ton' = supportsCarton ? unit : 'ton';

  const handleProductChange = (nextSlug: string) => {
    setSlug(nextSlug);
    if (!availableUnits(nextSlug).includes('carton')) {
      setUnit('ton');
      setQty((prev) => (prev > 30 ? 12 : Math.max(1, prev)));
    }
  };

  const handleUnitChange = (nextUnit: 'carton' | 'ton') => {
    if (nextUnit === 'carton' && !supportsCarton) return;
    setUnit(nextUnit);
    setQty(nextUnit === 'carton' ? 25 : 5);
  };

  const calc = useMemo(() => {
    const baseUnitPrice = bestPrice(slug, 1, effectiveUnit);
    const tierPrice = bestPrice(slug, qty, effectiveUnit);
    const discount = getVolumeDiscount(effectiveUnit, qty);

    // Apply volume discount cleanly on top of base unit price, taking the better customer price
    const discountedUnit = Math.min(tierPrice, Math.round(baseUnitPrice * (1 - discount.rate)));
    const gross = baseUnitPrice * qty;
    const netSubtotal = discountedUnit * qty;
    const savings = Math.max(0, gross - netSubtotal);
    const vat = isExport ? 0 : netSubtotal * VAT_RATE;
    const grandTotal = netSubtotal + vat;

    const estTons =
      effectiveUnit === 'ton' ? qty : Number((qty / selectedProduct.cartonsPerTon).toFixed(2));
    const estPallets = Math.max(1, Math.ceil(effectiveUnit === 'ton' ? qty : qty / 24));
    const containerNoteAr =
      estTons >= 20
        ? `يعادل ~${Math.ceil(estTons / 24)} حاوية 40 قدم (${estPallets} باليت)`
        : estTons >= 10
          ? `يعادل حاوية 20 قدم تقريباً (${estPallets} باليت)`
          : `الشحن التقديري: ${estPallets} باليت (${estTons} طن تقريباً)`;
    const containerNoteEn =
      estTons >= 20
        ? `Approx. ${Math.ceil(estTons / 24)} × 40ft container (${estPallets} pallets)`
        : estTons >= 10
          ? `Approx. 1 × 20ft container (${estPallets} pallets)`
          : `Est. logistics: ${estPallets} pallet(s) (~${estTons} metric tons)`;

    const effectiveRate = baseUnitPrice > 0 ? Math.max(0, (baseUnitPrice - discountedUnit) / baseUnitPrice) : 0;
    const effectiveRatePct = Math.round(effectiveRate * 100);
    const tierBadgeAr =
      effectiveRatePct > 0
        ? `خصم جملة (${effectiveRatePct}%)`
        : discount.labelAr;
    const tierBadgeEn =
      effectiveRatePct > 0
        ? `Bulk Discount (-${effectiveRatePct}%)`
        : discount.labelEn;

    return {
      baseUnitPrice,
      discountedUnit,
      discount,
      effectiveRatePct,
      tierBadgeAr,
      tierBadgeEn,
      netSubtotal,
      savings,
      vat,
      grandTotal,
      containerNoteAr,
      containerNoteEn,
    };
  }, [slug, effectiveUnit, qty, isExport, selectedProduct.cartonsPerTon]);

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 0 }).format(Math.round(n));

  const unitLabelAr = UNIT_LABELS[effectiveUnit].ar;
  const unitLabelEn = UNIT_LABELS[effectiveUnit].en;

  const whatsappQuoteMsg = ar
    ? [
        'السلام عليكم، أرغب بطلب عرض سعر جملة / تصدير من *فحم النخلة*:',
        `• المنتج: ${selectedProduct.ar}`,
        `• الكمية: ${qty} ${unitLabelAr}`,
        `• الشريحة: ${calc.tierBadgeAr}`,
        `• سعر الوحدة التقديري: ${fmt(calc.discountedUnit)} ر.س / ${unitLabelAr}`,
        `• نوع التوريد: ${isExport ? 'تصدير خارجي (0% ضريبة)' : 'توريد داخل المملكة (شامل 15% ضريبة)'}`,
        `• *الإجمالي التقديري: ${fmt(calc.grandTotal)} ر.س*`,
        `• اللوجستيات: ${calc.containerNoteAr}`,
      ].join('\n')
    : [
        'Hello Palm Charcoal, I would like a wholesale / export quotation:',
        `• Product: ${selectedProduct.en}`,
        `• Volume: ${qty} ${unitLabelEn}`,
        `• Discount Tier: ${calc.tierBadgeEn}`,
        `• Est. Unit Rate: ${fmt(calc.discountedUnit)} SAR / ${unitLabelEn}`,
        `• Delivery Type: ${isExport ? 'International Export (0% VAT)' : 'KSA Domestic (incl. 15% VAT)'}`,
        `• *Estimated Total: ${fmt(calc.grandTotal)} SAR*`,
        `• Logistics: ${calc.containerNoteEn}`,
      ].join('\n');

  const maxSlider = effectiveUnit === 'carton' ? 200 : 30;
  const presets = effectiveUnit === 'carton' ? CARTON_PRESETS : TON_PRESETS;

  return (
    <div className="mb-10 overflow-hidden rounded-brand-lg border border-gold/40 bg-surface shadow-soft">
      <div className="grid lg:grid-cols-12">
        {/* Left: Interactive Controls */}
        <div className="p-5 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
              <Calculator className="h-4 w-4" aria-hidden />
              {ar ? 'حاسبة الجملة والتصدير الفورية' : tx('Instant Wholesale & Export Calculator')}
            </span>
            <div className="inline-flex rounded-brand-sm border border-border bg-background p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setIsExport(false)}
                aria-pressed={!isExport}
                className={`rounded px-2.5 py-1 transition ${
                  !isExport ? 'bg-gold text-obsidian' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {ar ? 'داخل المملكة' : tx('KSA (+15% VAT)')}
              </button>
              <button
                type="button"
                onClick={() => setIsExport(true)}
                aria-pressed={isExport}
                className={`rounded px-2.5 py-1 transition ${
                  isExport ? 'bg-gold text-obsidian' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {ar ? 'تصدير (0% ضريبة)' : tx('Export (0% VAT)')}
              </button>
            </div>
          </div>

          <h3 className="mt-2.5 text-xl font-bold text-foreground sm:text-2xl">
            {ar
              ? 'احسب سعر الكميات بالكرتون أو الطن مع خصم الشرائح'
              : tx('Estimate Bulk Carton & Tonnage Rates with Volume Tiers')}
          </h3>

          {/* 1. Product Selector */}
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {ar ? '1. اختر نوع الفحم' : tx('1. Select Charcoal Line')}
            </p>
            <div className="flex flex-wrap gap-2">
              {WHOLESALE_PRODUCTS.map((p) => {
                const active = p.slug === slug;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => handleProductChange(p.slug)}
                    aria-pressed={active}
                    className={`rounded-brand-sm border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-gold bg-gold/15 text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:border-gold/50 hover:text-foreground'
                    }`}
                  >
                    {ar ? p.ar : tx(p.en)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Unit Mode + Quantity */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                {ar ? '2. وحدة التوريد' : tx('2. Supply Unit')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!supportsCarton}
                  onClick={() => handleUnitChange('carton')}
                  aria-pressed={effectiveUnit === 'carton'}
                  className={`rounded-brand-sm border py-2.5 text-sm font-semibold transition disabled:opacity-40 ${
                    effectiveUnit === 'carton'
                      ? 'border-gold bg-gold text-obsidian'
                      : 'border-border bg-background text-foreground hover:border-gold/50'
                  }`}
                >
                  {ar ? 'بالكرتون' : tx('By Carton')}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('ton')}
                  aria-pressed={effectiveUnit === 'ton'}
                  className={`rounded-brand-sm border py-2.5 text-sm font-semibold transition ${
                    effectiveUnit === 'ton'
                      ? 'border-gold bg-gold text-obsidian'
                      : 'border-border bg-background text-foreground hover:border-gold/50'
                  }`}
                >
                  {ar ? 'بالطن / حاوية' : tx('By Ton / Container')}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-muted-foreground">
                {ar ? `3. الكمية (${unitLabelAr})` : tx`3. Volume (${unitLabelEn})`}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={qty}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (Number.isFinite(parsed)) setQty(Math.max(1, Math.min(5000, Math.floor(parsed))));
                  }}
                  className="w-28 rounded-brand-sm border border-border bg-background px-3 py-2 text-center text-base font-bold tabular-nums outline-none focus:border-gold"
                />
                <input
                  type="range"
                  min={1}
                  max={maxSlider}
                  value={Math.min(qty, maxSlider)}
                  onChange={(e) => setQty(Number(e.target.value))}
                  aria-label={ar ? 'تحديد الكمية' : tx('Adjust volume')}
                  className="h-2 flex-1 cursor-pointer accent-[hsl(var(--gold-hi))]"
                />
              </div>
            </div>
          </div>

          {/* Quick Volume Presets */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const active = qty === preset.qty;
              return (
                <button
                  key={preset.qty}
                  type="button"
                  onClick={() => setQty(preset.qty)}
                  className={`rounded-brand-sm border px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-gold bg-gold/15 text-foreground'
                      : 'border-border/80 bg-background text-muted-foreground hover:border-gold/50 hover:text-foreground'
                  }`}
                >
                  {ar ? preset.ar : tx(preset.en)}
                </button>
              );
            })}
          </div>

          {/* Next Tier Hint */}
          {calc.discount.nextThreshold && calc.discount.nextRate && (
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-gold-ink">
              <Percent className="h-3.5 w-3.5" aria-hidden />
              {ar
                ? `ارفع الكمية إلى ${calc.discount.nextThreshold} ${unitLabelAr} للحصول على خصم ${Math.round(calc.discount.nextRate * 100)}% تلقائياً.`
                : tx`Increase to ${calc.discount.nextThreshold} ${unitLabelEn}s to unlock ${Math.round(calc.discount.nextRate * 100)}% bulk savings.`}
            </p>
          )}
        </div>

        {/* Right: Luxury Dark Quote Summary Panel */}
        <div className="flex flex-col justify-between bg-obsidian p-5 text-obsidian-foreground sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-gold/25 pb-3">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                {ar ? 'التسعيرة التقديرية' : tx('Estimated Quotation')}
              </span>
              <span className="rounded-brand-sm border border-gold/40 bg-obsidian-3 px-2.5 py-0.5 text-[11px] font-semibold text-gold-hi">
                {ar ? calc.tierBadgeAr : tx(calc.tierBadgeEn)}
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-baseline justify-between">
                <span className="text-obsidian-muted">{ar ? 'سعر الوحدة بعد الخصم' : tx('Net unit rate')}</span>
                <div className="text-end">
                  {calc.savings > 0 && (
                    <span className="me-2 text-xs text-obsidian-dim line-through tabular-nums">
                      {fmt(calc.baseUnitPrice)}
                    </span>
                  )}
                  <span className="text-base font-bold tabular-nums text-gold-hi">
                    {fmt(calc.discountedUnit)} {ar ? `ر.س / ${unitLabelAr}` : tx`SAR / ${unitLabelEn}`}
                  </span>
                </div>
              </div>

              <div className="flex justify-between">
                <span className="text-obsidian-muted">{ar ? 'المجموع الصافي' : tx('Net subtotal')}</span>
                <span className="font-semibold tabular-nums">
                  {fmt(calc.netSubtotal)} {ar ? 'ر.س' : tx('SAR')}
                </span>
              </div>

              {calc.savings > 0 && (
                <div className="flex justify-between text-whatsapp-ink">
                  <span>{ar ? 'إجمالي التوفير بالكمية' : tx('Volume savings')}</span>
                  <span className="font-bold tabular-nums">
                    − {fmt(calc.savings)} {ar ? 'ر.س' : tx('SAR')}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-obsidian-muted">
                <span>{isExport ? (ar ? 'الضريبة (تصدير 0%)' : tx('VAT (Export 0%)')) : (ar ? 'ضريبة القيمة المضافة 15%' : tx('VAT 15%'))}</span>
                <span className="tabular-nums">
                  {fmt(calc.vat)} {ar ? 'ر.س' : tx('SAR')}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-gold/25 pt-3">
                <span className="text-sm font-semibold">{ar ? 'الإجمالي التقديري' : tx('Estimated Total')}</span>
                <span className="text-2xl font-bold tabular-nums text-gold-hi">
                  {fmt(calc.grandTotal)} <span className="text-sm font-normal">{ar ? 'ر.س' : tx('SAR')}</span>
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-brand-sm border border-gold/20 bg-obsidian-2 p-3 text-xs text-obsidian-muted">
              <Container className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <span>{ar ? calc.containerNoteAr : tx(calc.containerNoteEn)}</span>
            </div>
          </div>

          <div className="mt-5 grid gap-2">
            <a
              {...waLinkProps(whatsappQuoteMsg)}
              className="flex w-full items-center justify-center gap-2 rounded-brand-sm bg-whatsapp-solid px-4 py-3 text-sm font-bold text-ivory transition hover:bg-whatsapp-solid-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              <span>
                {WHATSAPP_NUMBER
                  ? (ar ? 'إرسال التسعيرة عبر واتساب' : tx('Send Estimate via WhatsApp'))
                  : (ar ? 'إرسال طلب التسعيرة' : tx('Request This Estimate'))}
              </span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              {onApplyToForm && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyToForm({
                      product: selectedProduct.formProductName,
                      quantity: String(qty),
                      unit: effectiveUnit === 'carton' ? 'كرتون' : 'طن',
                      isExport,
                    });
                    toast.success(
                      ar ? 'تم تعبئة الكمية في نموذج عرض السعر أدناه' : tx('Quote form pre-filled below'),
                    );
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-brand-sm border border-gold/40 bg-obsidian-2 px-3 py-2.5 text-xs font-semibold text-gold-hi transition hover:bg-obsidian-3"
                >
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden />
                  <span>{ar ? 'تعبئة النموذج' : tx('Fill Quote Form')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const p = getProduct(slug);
                  add({
                    slug,
                    nameAr: selectedProduct.ar,
                    nameEn: selectedProduct.en,
                    image: p?.image,
                    unit: effectiveUnit,
                    qty,
                  });
                  setOpen(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-brand-sm border border-gold/40 bg-obsidian-2 px-3 py-2.5 text-xs font-semibold text-gold-hi transition hover:bg-obsidian-3"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                <span>{ar ? 'أضف للسلة' : tx('Add to Cart')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
