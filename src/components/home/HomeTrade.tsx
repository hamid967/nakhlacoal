import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, Building2, Globe2, FlaskConical, FileSpreadsheet, MessageCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { waLink } from '@/lib/brand';
import { HomeSection, HomeHeading } from './HomeSection';
import { WholesaleCalculator } from './WholesaleCalculator';

/**
 * 4 · B2B (wholesale & export):
 * - Instant Wholesale & Export Volume Calculator (cartons / tons / containers)
 * - Sample / formal quote request form synced with the calculator & WhatsApp fallback
 */
const PRODUCTS = [
  { v: 'فحم جوز الهند', en: 'Coconut charcoal' },
  { v: 'فحم البخور', en: 'Incense charcoal' },
  { v: 'فحم المعسل', en: 'Hookah charcoal' },
  { v: 'فحم الشواء', en: 'BBQ charcoal' },
  { v: 'تشكيلة منتجات', en: 'Mixed products' },
];
const UNITS = [
  { v: 'كرتون', en: 'Cartons' },
  { v: 'طن', en: 'Tonnes' },
  { v: 'حاوية', en: 'Containers' },
];

type TradeFormData = {
  kind: 'quote' | 'sample';
  full_name: string;
  company_name: string;
  phone: string;
  product: string;
  quantity: number;
  unit: string;
  destination: string;
};

function validateTradeForm(raw: {
  kind: string;
  full_name: string;
  company_name: string;
  phone: string;
  product: string;
  quantity: string;
  unit: string;
  destination: string;
}): TradeFormData | null {
  if (raw.kind !== 'quote' && raw.kind !== 'sample') return null;
  const full_name = raw.full_name.trim();
  const company_name = raw.company_name.trim();
  const phone = raw.phone.trim();
  const destination = raw.destination.trim();
  const quantity = Number(raw.quantity);
  if (full_name.length < 2 || full_name.length > 120) return null;
  if (company_name.length < 2 || company_name.length > 200) return null;
  if (phone.length < 7 || phone.length > 25) return null;
  if (raw.product.length < 2) return null;
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) return null;
  if (destination.length > 160) return null;
  return {
    kind: raw.kind,
    full_name,
    company_name,
    phone,
    product: raw.product,
    quantity,
    unit: raw.unit,
    destination,
  };
}

export function HomeTrade() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const { user } = useAuth();
  const [f, setF] = useState({
    kind: 'quote',
    full_name: '',
    company_name: '',
    phone: '',
    product: PRODUCTS[0].v,
    quantity: '25',
    unit: UNITS[0].v,
    destination: '',
  });
  const [busy, setBusy] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [doneWhatsAppUrl, setDoneWhatsAppUrl] = useState<string>('');
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = validateTradeForm(f);
    if (!d) {
      toast.error(
        ar
          ? 'أكمل الحقول المطلوبة: الاسم، المنشأة، الجوال، الكمية'
          : 'Fill in name, company, phone and quantity',
      );
      return;
    }
    const id = crypto.randomUUID();
    setBusy(true);

    const hasEnv = Boolean(
      (import.meta.env.VITE_SUPABASE_URL ?? '').trim() &&
      (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim(),
    );
    if (hasEnv) {
      const { supabase, isSupabaseConfigured } = await import('@/integrations/supabase/client');
      if (isSupabaseConfigured) {
        const { error } = await supabase.from('quote_requests').insert({
          id,
          full_name: d.full_name,
          company_name: d.company_name,
          phone: d.phone,
          product: d.product,
          quantity: d.kind === 'sample' ? 1 : d.quantity,
          unit: d.kind === 'sample' ? 'عينة' : d.unit,
          destination: d.destination || null,
          notes:
            d.kind === 'sample'
              ? `[طلب عينة] الكمية المتوقعة: ${d.quantity} ${d.unit}`
              : '[الصفحة الرئيسية]',
          user_id: user?.id ?? null,
        });
        if (error) {
          // Still allow instant WhatsApp handoff instead of blocking the lead
          toast.info(ar ? 'تم تجهيز الطلب للإرسال المباشر عبر واتساب' : 'Request prepared for instant WhatsApp handoff');
        }
      }
    }

    const msg = ar
      ? [
          `السلام عليكم، ${d.kind === 'sample' ? 'أرغب بطلب عينة تجارية' : 'أرغب بطلب عرض سعر رسمي'} من *فحم النخلة*:`,
          `• رقم المرجع: ${id.slice(0, 8).toUpperCase()}`,
          `• الاسم: ${d.full_name}`,
          `• المنشأة: ${d.company_name}`,
          `• الجوال: ${d.phone}`,
          `• المنتج: ${d.product}`,
          `• الكمية: ${d.quantity} ${d.unit}`,
          ...(d.destination ? [`• الوجهة: ${d.destination}`] : []),
        ].join('\n')
      : [
          `Hello Palm Charcoal, I would like a ${d.kind === 'sample' ? 'commercial sample' : 'formal quotation'}:`,
          `• Ref: ${id.slice(0, 8).toUpperCase()}`,
          `• Name: ${d.full_name}`,
          `• Company: ${d.company_name}`,
          `• Phone: ${d.phone}`,
          `• Product: ${d.product}`,
          `• Volume: ${d.quantity} ${d.unit}`,
          ...(d.destination ? [`• Destination: ${d.destination}`] : []),
        ].join('\n');

    setDoneWhatsAppUrl(waLink(msg));
    setBusy(false);
    setDoneId(id);
  };

  const field =
    'mt-1 w-full rounded-brand-md border border-border bg-background px-3 py-2.5 text-[15px] outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';
  const perks = ar
    ? [
        [Building2, 'أسعار شرائح حسب الكمية للمطاعم والمقاهي والموزعين'],
        [Globe2, 'تصدير بحاويات مع شهادات المنشأ والمواصفات'],
        [FlaskConical, 'عينة للتجربة قبل الطلب الكبير'],
        [FileSpreadsheet, 'فاتورة ضريبية ومتابعة عبر بوابة العملاء'],
      ] as const
    : [
        [Building2, 'Tiered pricing for restaurants, cafés and distributors'],
        [Globe2, 'Container export with origin & spec certificates'],
        [FlaskConical, 'Trial sample before a large order'],
        [FileSpreadsheet, 'VAT invoice and tracking in the customer portal'],
      ] as const;

  return (
    <HomeSection id="trade" labelledBy="trade-title">
      <HomeHeading
        id="trade-title"
        eyebrow={ar ? 'للشركات · الجملة والتصدير' : 'Business · wholesale & export'}
        title={ar ? 'حاسبة الجملة وطلب عروض الأسعار' : 'Wholesale Calculator & Trade Quotes'}
        lead={
          ar
            ? 'احسب السعر التقديري فوراً بالكرتون أو الطن مع خصم الكميات، ثم أرسل الطلب مباشرة عبر واتساب أو النموذج الرسمي.'
            : 'Estimate bulk carton or tonnage rates with automatic volume tiers, then send directly via WhatsApp or our formal quote desk.'
        }
      />

      {/* Instant Interactive Wholesale & Export Volume Calculator */}
      <WholesaleCalculator
        ar={ar}
        onApplyToForm={({ product, quantity, unit, isExport }) => {
          setF((prev) => ({
            ...prev,
            kind: 'quote',
            product,
            quantity,
            unit,
            destination: isExport && !prev.destination ? (ar ? 'تصدير دولي' : 'International Export') : prev.destination,
          }));
          setDoneId(null);
        }}
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h3 className="text-xl font-bold text-foreground sm:text-2xl">
            {ar ? 'مزايا التوريد التجاري والتصدير' : 'Commercial Supply & Export Perks'}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {ar
              ? 'فريق مبيعات الجملة في جدة يجهّز العروض الرسمية وعينات الفحص خلال يوم عمل واحد.'
              : 'Our Jeddah wholesale desk prepares formal quotations and trial samples within one business day.'}
          </p>
          <ul className="mt-6 space-y-4">
            {perks.map(([Icon, text]) => (
              <li key={text} className="flex items-start gap-3 text-[15px]">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-ink" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          {doneId ? (
            <div role="status" className="rounded-brand-lg border border-gold/35 bg-surface p-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden />
              <h3 className="mt-3 !font-body text-lg font-bold">
                {ar ? 'تم تجهيز وتسجيل طلبك بنجاح' : 'Request received & ready'}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {ar ? 'رقم الطلب' : 'Reference'}:{' '}
                <bdi dir="ltr" className="font-mono font-semibold">
                  {doneId.slice(0, 8).toUpperCase()}
                </bdi>
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {doneWhatsAppUrl && (
                  <a
                    href={doneWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-brand-sm bg-whatsapp-solid px-5 py-2.5 text-sm font-bold text-ivory transition hover:bg-whatsapp-solid-hover"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden />
                    <span>{ar ? 'أرسله الآن عبر واتساب' : 'Send Now via WhatsApp'}</span>
                  </a>
                )}
                <Link to={`/quote/track?id=${doneId}`} className="btn-ghost-gold">
                  {ar ? 'تتبّع الطلب' : 'Track request'}
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={submit}
              noValidate
              className="rounded-brand-lg border border-border bg-surface p-5 shadow-soft sm:p-8"
            >
              <fieldset className="mb-5">
                <legend className="text-sm font-semibold">{ar ? 'نوع الطلب' : 'Request type'}</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['quote', 'sample'] as const).map((k) => (
                    <label
                      key={k}
                      className={`flex min-h-11 cursor-pointer items-center justify-center rounded-brand-md border px-3 text-sm font-semibold transition ${
                        f.kind === k ? 'border-gold bg-gold/15' : 'border-border'
                      }`}
                    >
                      <input
                        type="radio"
                        name="kind"
                        value={k}
                        checked={f.kind === k}
                        onChange={() => set('kind', k)}
                        className="sr-only"
                      />
                      {k === 'quote' ? (ar ? 'عرض سعر رسمي' : 'Formal Quote') : (ar ? 'طلب عينة' : 'Sample')}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  {ar ? 'الاسم' : 'Name'}
                  <input
                    required
                    autoComplete="name"
                    value={f.full_name}
                    onChange={(e) => set('full_name', e.target.value)}
                    className={field}
                  />
                </label>
                <label className="text-sm font-medium">
                  {ar ? 'المنشأة / الشركة' : 'Company'}
                  <input
                    required
                    autoComplete="organization"
                    value={f.company_name}
                    onChange={(e) => set('company_name', e.target.value)}
                    className={field}
                  />
                </label>
                <label className="text-sm font-medium">
                  {ar ? 'الجوال' : 'Phone'}
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    dir="ltr"
                    value={f.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    className={`${field} text-start`}
                    placeholder="05xxxxxxxx"
                  />
                </label>
                <label className="text-sm font-medium">
                  {ar ? 'المنتج' : 'Product'}
                  <select
                    value={f.product}
                    onChange={(e) => set('product', e.target.value)}
                    className={field}
                  >
                    {PRODUCTS.map((p) => (
                      <option key={p.v} value={p.v}>
                        {ar ? p.v : p.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  {f.kind === 'sample'
                    ? ar
                      ? 'الكمية المتوقعة لاحقاً'
                      : 'Expected volume'
                    : ar
                      ? 'الكمية'
                      : 'Quantity'}
                  <div className="flex gap-2">
                    <input
                      required
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={f.quantity}
                      onChange={(e) => set('quantity', e.target.value)}
                      className={field}
                    />
                    <select
                      value={f.unit}
                      onChange={(e) => set('unit', e.target.value)}
                      className={`${field} max-w-32`}
                      aria-label={ar ? 'الوحدة' : 'Unit'}
                    >
                      {UNITS.map((u) => (
                        <option key={u.v} value={u.v}>
                          {ar ? u.v : u.en}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
                <label className="text-sm font-medium">
                  {ar ? 'بلد الوجهة (للتصدير)' : 'Destination country (export)'}
                  <input
                    value={f.destination}
                    onChange={(e) => set('destination', e.target.value)}
                    className={field}
                    placeholder={ar ? 'اختياري' : 'Optional'}
                  />
                </label>
              </div>
              <button type="submit" disabled={busy} className="btn-gold mt-6 w-full disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {f.kind === 'sample'
                  ? ar
                    ? 'اطلب عينة'
                    : 'Request sample'
                  : ar
                    ? 'اطلب عرض سعر'
                    : 'Request quote'}
              </button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                {ar ? 'تحتاج تفاصيل أكثر؟ ' : 'Need more detail? '}
                <Link to="/quote" className="text-gold-ink underline underline-offset-4">
                  {ar ? 'النموذج الكامل' : 'Full quote form'}
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </HomeSection>
  );
}
