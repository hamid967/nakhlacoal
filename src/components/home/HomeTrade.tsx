import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, Building2, Globe2, FlaskConical, FileSpreadsheet } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { HomeSection, HomeHeading } from './HomeSection';

/**
 * 4 · B2B (wholesale & export). No cart here: a sample / quote request that
 * lands in quote_requests (admin → عروض الأسعار). The id is generated in the
 * browser because anonymous visitors may insert but not read the table.
 */
const PRODUCTS = [
  { v: 'فحم المعسل', en: 'Hookah charcoal' },
  { v: 'فحم البخور', en: 'Incense charcoal' },
  { v: 'فحم الشواء', en: 'BBQ charcoal' },
  { v: 'فحم جوز الهند', en: 'Coconut charcoal' },
  { v: 'تشكيلة منتجات', en: 'Mixed products' },
];
const UNITS = [
  { v: 'كرتون', en: 'Cartons' },
  { v: 'طن', en: 'Tonnes' },
  { v: 'حاوية', en: 'Containers' },
];

const schema = z.object({
  kind: z.enum(['quote', 'sample']),
  full_name: z.string().trim().min(2).max(120),
  company_name: z.string().trim().min(2).max(200),
  phone: z.string().trim().min(7).max(25),
  product: z.string().min(2),
  quantity: z.coerce.number().positive().max(1_000_000),
  unit: z.string(),
  destination: z.string().trim().max(160).optional(),
});

export function HomeTrade() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const { user } = useAuth();
  const [f, setF] = useState({ kind: 'quote', full_name: '', company_name: '', phone: '', product: PRODUCTS[0].v, quantity: '', unit: UNITS[0].v, destination: '' });
  const [busy, setBusy] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      toast.error(ar ? 'أكمل الحقول المطلوبة: الاسم، المنشأة، الجوال، الكمية' : 'Fill in name, company, phone and quantity');
      return;
    }
    const d = parsed.data;
    const id = crypto.randomUUID();
    setBusy(true);
    const { error } = await supabase.from('quote_requests').insert({
      id,
      full_name: d.full_name,
      company_name: d.company_name,
      phone: d.phone,
      product: d.product,
      quantity: d.kind === 'sample' ? 1 : d.quantity,
      unit: d.kind === 'sample' ? 'عينة' : d.unit,
      destination: d.destination || null,
      notes: d.kind === 'sample' ? `[طلب عينة] الكمية المتوقعة: ${d.quantity} ${d.unit}` : '[الصفحة الرئيسية]',
      user_id: user?.id ?? null,
    });
    setBusy(false);
    if (error) {
      toast.error(ar ? 'تعذّر الإرسال، حاول مجدداً أو تواصل عبر واتساب' : 'Could not send — try again or use WhatsApp');
      return;
    }
    setDoneId(id);
  };

  const field = 'mt-1 w-full rounded-brand-md border border-border bg-background px-3 py-2.5 text-[15px] outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';
  const perks = ar
    ? [[Building2, 'أسعار شرائح حسب الكمية للمطاعم والمقاهي والموزعين'], [Globe2, 'تصدير بحاويات مع شهادات المنشأ والمواصفات'], [FlaskConical, 'عينة للتجربة قبل الطلب الكبير'], [FileSpreadsheet, 'فاتورة ضريبية ومتابعة عبر بوابة العملاء']] as const
    : [[Building2, 'Tiered pricing for restaurants, cafés and distributors'], [Globe2, 'Container export with origin & spec certificates'], [FlaskConical, 'Trial sample before a large order'], [FileSpreadsheet, 'VAT invoice and tracking in the customer portal']] as const;

  return (
    <HomeSection id="trade" labelledBy="trade-title">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <HomeHeading
            id="trade-title"
            eyebrow={ar ? 'للشركات · الجملة والتصدير' : 'Business · wholesale & export'}
            title={ar ? 'اطلب عينة أو عرض سعر' : 'Request a sample or a quote'}
            lead={ar ? 'هذا المسار للكميات التجارية فقط ولا يمر بالسلة. نرد خلال يوم عمل.' : 'For trade volumes only — it does not go through the cart. We reply within one business day.'}
          />
          <ul className="space-y-4">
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
            <div role="status" className="rounded-brand-lg border border-border bg-surface p-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden />
              <h3 className="mt-3 !font-body text-lg font-bold">{ar ? 'تم استلام طلبك' : 'Request received'}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {ar ? 'رقم الطلب' : 'Reference'}: <bdi dir="ltr" className="font-mono">{doneId.slice(0, 8)}</bdi>
              </p>
              <Link to={`/quote/track?id=${doneId}`} className="btn-ghost-gold mt-5">{ar ? 'تتبّع الطلب' : 'Track request'}</Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="rounded-brand-lg border border-border bg-surface p-5 shadow-soft sm:p-8">
              <fieldset className="mb-5">
                <legend className="text-sm font-semibold">{ar ? 'نوع الطلب' : 'Request type'}</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['quote', 'sample'] as const).map((k) => (
                    <label key={k} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-brand-md border px-3 text-sm font-semibold transition ${f.kind === k ? 'border-gold bg-gold/15' : 'border-border'}`}>
                      <input type="radio" name="kind" value={k} checked={f.kind === k} onChange={() => set('kind', k)} className="sr-only" />
                      {k === 'quote' ? (ar ? 'عرض سعر' : 'Quote') : (ar ? 'عينة' : 'Sample')}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">{ar ? 'الاسم' : 'Name'}
                  <input required autoComplete="name" value={f.full_name} onChange={(e) => set('full_name', e.target.value)} className={field} />
                </label>
                <label className="text-sm font-medium">{ar ? 'المنشأة / الشركة' : 'Company'}
                  <input required autoComplete="organization" value={f.company_name} onChange={(e) => set('company_name', e.target.value)} className={field} />
                </label>
                <label className="text-sm font-medium">{ar ? 'الجوال' : 'Phone'}
                  <input required type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={f.phone} onChange={(e) => set('phone', e.target.value)} className={`${field} text-start`} placeholder="05xxxxxxxx" />
                </label>
                <label className="text-sm font-medium">{ar ? 'المنتج' : 'Product'}
                  <select value={f.product} onChange={(e) => set('product', e.target.value)} className={field}>
                    {PRODUCTS.map((p) => <option key={p.v} value={p.v}>{ar ? p.v : p.en}</option>)}
                  </select>
                </label>
                <label className="text-sm font-medium">{f.kind === 'sample' ? (ar ? 'الكمية المتوقعة لاحقاً' : 'Expected volume') : (ar ? 'الكمية' : 'Quantity')}
                  <div className="flex gap-2">
                    <input required type="number" min={1} inputMode="numeric" value={f.quantity} onChange={(e) => set('quantity', e.target.value)} className={field} />
                    <select value={f.unit} onChange={(e) => set('unit', e.target.value)} className={`${field} max-w-32`} aria-label={ar ? 'الوحدة' : 'Unit'}>
                      {UNITS.map((u) => <option key={u.v} value={u.v}>{ar ? u.v : u.en}</option>)}
                    </select>
                  </div>
                </label>
                <label className="text-sm font-medium">{ar ? 'بلد الوجهة (للتصدير)' : 'Destination country (export)'}
                  <input value={f.destination} onChange={(e) => set('destination', e.target.value)} className={field} placeholder={ar ? 'اختياري' : 'Optional'} />
                </label>
              </div>
              <button type="submit" disabled={busy} className="btn-gold mt-6 w-full disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {f.kind === 'sample' ? (ar ? 'اطلب عينة' : 'Request sample') : (ar ? 'اطلب عرض سعر' : 'Request quote')}
              </button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                {ar ? 'تحتاج تفاصيل أكثر؟ ' : 'Need more detail? '}
                <Link to="/quote" className="text-gold-ink underline underline-offset-4">{ar ? 'النموذج الكامل' : 'Full quote form'}</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </HomeSection>
  );
}
