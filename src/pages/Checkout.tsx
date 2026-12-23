import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Landmark,
  Loader2,
  MessageCircle,
  Truck,
  User,
} from 'lucide-react';
import { useCart, type CartItem } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { bestPrice, UNIT_LABELS } from '@/data/pricing';
import { buildOrderWhatsAppText, buildOrderWhatsAppUrl } from '@/lib/whatsappOrder';
import { SeoHead } from '@/components/SeoHead';
import { toast } from 'sonner';

const Schema = z.object({
  buyer_type: z.enum(['individual', 'business']),
  contact_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().max(255).optional().or(z.literal('')),
  company_name: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(4).max(300),
  notes: z.string().trim().max(500).optional(),
  payment_method: z.enum(['cash_on_delivery', 'bank_transfer', 'moyasar']),
});

type ConfirmedOrder = {
  ref: string;
  items: CartItem[];
  subtotal: number;
  vat: number;
  total: number;
  whatsappUrl: string;
  whatsappText: string;
  contactName: string;
  city: string;
};

const QUICK_CITIES_AR = ['جدة', 'الرياض', 'الدمام', 'مكة المكرمة', 'المدينة المنورة', 'الخبر'];
const QUICK_CITIES_EN = ['Jeddah', 'Riyadh', 'Dammam', 'Makkah', 'Madinah', 'Khobar'];

function generateOrderRef(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `NKH-${num}`;
}

export default function Checkout() {
  const { items, subtotal, vat, total, clear } = useCart();
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(true);
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);
  const [form, setForm] = useState({
    buyer_type: 'individual' as 'individual' | 'business',
    contact_name: '',
    phone: '',
    email: user?.email ?? '',
    company_name: '',
    city: '',
    address: '',
    notes: '',
    payment_method: 'cash_on_delivery' as 'cash_on_delivery' | 'bank_transfer' | 'moyasar',
  });

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', { maximumFractionDigits: 2 }).format(n);

  const quickCities = isAr ? QUICK_CITIES_AR : QUICK_CITIES_EN;

  const liveWhatsAppUrl = buildOrderWhatsAppUrl(items, subtotal, vat, total, isAr, {
    contactName: form.contact_name.trim() || undefined,
    phone: form.phone.trim() || undefined,
    companyName: form.buyer_type === 'business' ? form.company_name.trim() || undefined : undefined,
    city: form.city.trim() || undefined,
    address: form.address.trim() || undefined,
    paymentMethod: form.payment_method,
    notes: form.notes.trim() || undefined,
  });

  if (confirmed) {
    return (
      <div className="container max-w-2xl px-4 py-12" dir={isAr ? 'rtl' : 'ltr'}>
        <SeoHead
          title={isAr ? 'تم تسجيل طلبك | فحم النخلة' : 'Order Confirmed | Palm Charcoal'}
          description={isAr ? 'تم استلام طلبك بنجاح ويمكنك إرسال تفاصيله فوراً عبر واتساب.' : 'Your Palm Charcoal order has been recorded and is ready to send via WhatsApp.'}
          noindex
        />
        <div className="rounded-2xl border border-[hsl(var(--gold-hi)/0.35)] bg-[hsl(var(--card))] p-6 text-center shadow-soft sm:p-10">
          <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-[hsl(var(--gold-hi))]" />
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {isAr ? 'تم تسجيل طلبك بنجاح!' : 'Your order is confirmed!'}
          </h1>
          <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
            {isAr
              ? `رقم الطلب المرجعي: ${confirmed.ref} · التوصيل إلى ${confirmed.city}`
              : `Reference: ${confirmed.ref} · Delivery to ${confirmed.city}`}
          </p>

          <div className="mt-6 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-4 text-start text-sm">
            <ul className="space-y-1.5">
              {confirmed.items.map((it) => {
                const lineTotal = bestPrice(it.slug, it.qty, it.unit) * it.qty;
                const uLabel = isAr ? UNIT_LABELS[it.unit]?.ar : UNIT_LABELS[it.unit]?.en;
                return (
                  <li key={`${it.slug}-${it.unit}`} className="flex justify-between gap-2">
                    <span>
                      {isAr ? it.nameAr : it.nameEn} × {it.qty} {uLabel}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {fmt(lineTotal)} {isAr ? 'ر.س' : 'SAR'}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex justify-between border-t border-[hsl(var(--border))] pt-3 text-base font-bold">
              <span>{isAr ? 'الإجمالي شامل الضريبة (15%)' : 'Total (incl. 15% VAT)'}</span>
              <span className="tabular-nums text-[hsl(var(--gold-hi))]">
                {fmt(confirmed.total)} {isAr ? 'ر.س' : 'SAR'}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <a
              href={confirmed.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1C8B48] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#17743C]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              <span>{isAr ? 'إرسال الطلب عبر واتساب الآن' : 'Send Order via WhatsApp Now'}</span>
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(confirmed.whatsappText);
                  setCopied(true);
                  toast.success(isAr ? 'تم نسخ ملخص الطلب' : 'Order summary copied');
                  window.setTimeout(() => setCopied(false), 2500);
                } catch {
                  toast.error(isAr ? 'تعذر النسخ' : 'Could not copy');
                }
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-[hsl(var(--gold-hi)/0.4)] px-5 py-3.5 text-sm font-semibold transition hover:bg-[hsl(var(--muted))]"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ ملخص الطلب' : 'Copy Order Summary')}</span>
            </button>
          </div>

          <Link
            to="/"
            className="mt-6 inline-block text-sm text-[hsl(var(--gold-hi))] underline underline-offset-4"
          >
            {isAr ? 'العودة للصفحة الرئيسية' : 'Back to Home'}
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-4">
        <SeoHead
          title={isAr ? 'إتمام الطلب' : 'Checkout'}
          description={isAr ? 'أكمل شراء منتجات فحم النخلة بأمان وسرعة.' : 'Complete your Palm Charcoal order quickly and securely.'}
          noindex
        />
        <div className="text-center">
          <h1 className="mb-2 font-display text-2xl">{isAr ? 'سلتك فارغة' : 'Your cart is empty'}</h1>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="mt-4 rounded-xl bg-[hsl(var(--gold-hi))] px-6 py-3 font-bold text-[hsl(var(--ink))]"
          >
            {isAr ? 'تصفح المنتجات' : 'Browse products'}
          </button>
        </div>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Schema.safeParse(form);
    if (!parsed.success) {
      toast.error(
        isAr
          ? 'يرجى إدخال الاسم، رقم الجوال الصحيح، المدينة، والعنوان'
          : 'Please enter your name, valid phone number, city, and address',
      );
      return;
    }
    if (!legalAccepted) {
      toast.error(
        isAr ? 'يجب الموافقة على الشروط وسياسة الخصوصية' : 'Please accept the terms & privacy policy',
      );
      return;
    }

    setLoading(true);
    const snapshotItems = [...items];
    const snapshotSubtotal = subtotal;
    const snapshotVat = vat;
    const snapshotTotal = total;
    const ref = generateOrderRef();
    const companyValue =
      form.buyer_type === 'business' && form.company_name.trim()
        ? form.company_name.trim()
        : isAr
          ? 'طلب أفراد'
          : 'Individual';

    try {
      let persistedRef = ref;

      if (isSupabaseConfigured) {
        const first = snapshotItems[0];
        const totalQty = snapshotItems.reduce((s, i) => s + i.qty, 0);
        const unitPrice = snapshotSubtotal / Math.max(totalQty, 1);

        const pricingSnapshot = {
          currency: 'SAR',
          vat_rate: 0.15,
          subtotal: Math.round(snapshotSubtotal * 100) / 100,
          vat: Math.round(snapshotVat * 100) / 100,
          total: Math.round(snapshotTotal * 100) / 100,
          items: snapshotItems.map((i) => ({ slug: i.slug, qty: i.qty, unit: i.unit })),
          computed_at: new Date().toISOString(),
          source: 'client_cart_v2',
        };

        const insertRes = await supabase.from('orders').insert({
          user_id: user?.id ?? null,
          status: 'new',
          product_type: snapshotItems.length === 1 ? first.slug : 'mixed',
          quantity: totalQty,
          unit: first.unit,
          unit_price_sar: unitPrice,
          contact_name: form.contact_name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || null,
          company_name: companyValue,
          city: form.city.trim(),
          address: form.address.trim(),
          notes: form.notes.trim() || null,
          payment_method: form.payment_method,
          country: 'SA',
          items: snapshotItems.map((i) => ({
            slug: i.slug,
            nameAr: i.nameAr,
            nameEn: i.nameEn,
            qty: i.qty,
            unit: i.unit,
          })),
          pricing_snapshot: pricingSnapshot,
          legal_accepted_at: new Date().toISOString(),
        } as never);

        if (!insertRes.error && user?.id) {
          const { data: latest } = await supabase
            .from('orders')
            .select('id')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          const dbId = (latest as { id: string } | null)?.id;
          if (dbId) {
            persistedRef = dbId.slice(0, 8).toUpperCase();
            if (form.payment_method === 'moyasar') {
              const { data: session, error: sessErr } = await supabase.functions.invoke(
                'payments-create-session',
                { body: { order_id: dbId } },
              );
              if (!sessErr && session?.redirect_url) {
                clear();
                window.location.href = session.redirect_url as string;
                return;
              }
            }
          }
        }
      }

      // Persist order locally as well so customers always retain their confirmation record
      try {
        const key = 'palmcharcoal_recent_orders_v1';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const next = [
          {
            ref: persistedRef,
            createdAt: new Date().toISOString(),
            total: snapshotTotal,
            city: form.city.trim(),
            items: snapshotItems,
          },
          ...(Array.isArray(existing) ? existing.slice(0, 9) : []),
        ];
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }

      const meta = {
        ref: persistedRef,
        contactName: form.contact_name.trim(),
        phone: form.phone.trim(),
        companyName: form.buyer_type === 'business' ? form.company_name.trim() || undefined : undefined,
        city: form.city.trim(),
        address: form.address.trim(),
        paymentMethod: form.payment_method,
        notes: form.notes.trim() || undefined,
      };
      const whatsappText = buildOrderWhatsAppText(
        snapshotItems,
        snapshotSubtotal,
        snapshotVat,
        snapshotTotal,
        isAr,
        meta,
      );
      const whatsappUrl = buildOrderWhatsAppUrl(
        snapshotItems,
        snapshotSubtotal,
        snapshotVat,
        snapshotTotal,
        isAr,
        meta,
      );

      clear();
      setConfirmed({
        ref: persistedRef,
        items: snapshotItems,
        subtotal: snapshotSubtotal,
        vat: snapshotVat,
        total: snapshotTotal,
        whatsappUrl,
        whatsappText,
        contactName: form.contact_name.trim(),
        city: form.city.trim(),
      });
      toast.success(isAr ? 'تم تسجيل الطلب — يمكنك إرساله الآن عبر واتساب' : 'Order recorded — ready to send via WhatsApp');
    } catch {
      toast.error(isAr ? 'تعذر إتمام الطلب، يمكنك إرساله مباشرة عبر واتساب' : 'Could not submit online — use WhatsApp below');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container max-w-5xl px-4 py-10" dir={isAr ? 'rtl' : 'ltr'}>
      <SeoHead
        title={isAr ? 'إتمام الطلب السريع | فحم النخلة' : 'Quick Checkout | Palm Charcoal'}
        description={isAr ? 'أكمل طلبك بخطوة واحدة مع خيار الإرسال المباشر عبر واتساب.' : 'Complete your Palm Charcoal order in one step with instant WhatsApp confirmation.'}
        noindex
      />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-hi))]">
            {isAr ? 'طلب سريع ومباشر' : 'Fast Direct Checkout'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold">
            {isAr ? 'إتمام الطلب' : 'Checkout'}
          </h1>
        </div>
        <a
          href={liveWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#123020] px-4 py-2.5 text-sm font-bold text-[#7CF4A8] transition hover:bg-[#173D29]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          <span>{isAr ? 'اختصار: اطلب عبر واتساب مباشرة' : 'Shortcut: Order via WhatsApp'}</span>
        </a>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr,370px]">
        <form
          onSubmit={submit}
          noValidate
          className="space-y-5 rounded-2xl border border-[hsl(var(--gold-hi)/0.22)] bg-[hsl(var(--card))] p-5 sm:p-7"
        >
          {/* Individual vs Business toggle (no mandatory company for retail buyers) */}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">
              {isAr ? 'نوع العميل' : 'Customer Type'}
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, buyer_type: 'individual' }))}
                aria-pressed={form.buyer_type === 'individual'}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                  form.buyer_type === 'individual'
                    ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.15)] text-foreground'
                    : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]'
                }`}
              >
                <User className="h-4 w-4" aria-hidden />
                <span>{isAr ? 'طلب أفراد' : 'Individual'}</span>
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, buyer_type: 'business' }))}
                aria-pressed={form.buyer_type === 'business'}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                  form.buyer_type === 'business'
                    ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.15)] text-foreground'
                    : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]'
                }`}
              >
                <Building2 className="h-4 w-4" aria-hidden />
                <span>{isAr ? 'شركة / مطعم / مقهى' : 'Business / HoReCa'}</span>
              </button>
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={isAr ? 'الاسم الكامل' : 'Full name'}
              value={form.contact_name}
              onChange={(v) => setForm((f) => ({ ...f, contact_name: v }))}
              placeholder={isAr ? 'محمد العتيبي' : 'Full name'}
              required
            />
            <Field
              label={isAr ? 'رقم الجوال (واتساب)' : 'Mobile (WhatsApp)'}
              value={form.phone}
              onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
              type="tel"
              placeholder="05xxxxxxxx"
              dir="ltr"
              required
            />
          </div>

          {form.buyer_type === 'business' && (
            <Field
              label={isAr ? 'اسم المنشأة أو الشركة (اختياري)' : 'Company / Business name (optional)'}
              value={form.company_name}
              onChange={(v) => setForm((f) => ({ ...f, company_name: v }))}
              placeholder={isAr ? 'مطعم / مقهى / مؤسسة...' : 'Restaurant / Café / Co.'}
            />
          )}

          {/* City + quick Saudi city selector */}
          <div>
            <Field
              label={isAr ? 'المدينة' : 'City'}
              value={form.city}
              onChange={(v) => setForm((f) => ({ ...f, city: v }))}
              placeholder={isAr ? 'جدة، الرياض، الدمام...' : 'Jeddah, Riyadh, Dammam...'}
              required
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickCities.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, city: c }))}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    form.city === c
                      ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.15)] text-foreground'
                      : 'border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--muted-foreground))] hover:text-foreground'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <Field
            label={isAr ? 'الحي والعنوان التفصيلي' : 'District & delivery address'}
            value={form.address}
            onChange={(v) => setForm((f) => ({ ...f, address: v }))}
            placeholder={isAr ? 'الحي، الشارع، رقم المبنى أو المعلم القريب' : 'District, street, building or landmark'}
            required
          />

          {/* Payment method cards */}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">
              {isAr ? 'طريقة الدفع المفضلة' : 'Preferred payment method'}
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { id: 'cash_on_delivery', icon: Truck, ar: 'عند الاستلام', en: 'Cash on delivery' },
                { id: 'bank_transfer', icon: Landmark, ar: 'تحويل بنكي', en: 'Bank transfer' },
                { id: 'moyasar', icon: CreditCard, ar: 'مدى / بطاقة', en: 'Mada / Card' },
              ].map((m) => {
                const Icon = m.icon;
                const active = form.payment_method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        payment_method: m.id as 'cash_on_delivery' | 'bank_transfer' | 'moyasar',
                      }))
                    }
                    aria-pressed={active}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                      active
                        ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.15)] text-foreground'
                        : 'border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--muted-foreground))]'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[hsl(var(--gold-hi))]" aria-hidden />
                    <span>{isAr ? m.ar : m.en}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Field
            label={isAr ? 'ملاحظات إضافية (اختياري)' : 'Notes (optional)'}
            value={form.notes}
            onChange={(v) => setForm((f) => ({ ...f, notes: v }))}
            placeholder={isAr ? 'وقت التوصيل المفضل أو أي تفاصيل إضافية' : 'Preferred delivery time or instructions'}
            textarea
          />

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[hsl(var(--gold-hi)/0.25)] bg-[hsl(var(--muted)/0.3)] p-3">
            <input
              type="checkbox"
              checked={legalAccepted}
              onChange={(e) => setLegalAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[hsl(var(--gold-hi))]"
            />
            <span className="text-xs leading-relaxed text-[hsl(var(--muted-foreground))]">
              {isAr ? (
                <>
                  أوافق على{' '}
                  <Link to="/terms" target="_blank" className="text-[hsl(var(--gold-hi))] underline">
                    الشروط والأحكام
                  </Link>{' '}
                  و
                  <Link to="/shipping-policy" target="_blank" className="text-[hsl(var(--gold-hi))] underline">
                    سياسة الشحن والاسترجاع
                  </Link>
                  .
                </>
              ) : (
                <>
                  I agree to the{' '}
                  <Link to="/terms" target="_blank" className="text-[hsl(var(--gold-hi))] underline">
                    Terms
                  </Link>{' '}
                  and{' '}
                  <Link to="/shipping-policy" target="_blank" className="text-[hsl(var(--gold-hi))] underline">
                    Shipping & Refund Policy
                  </Link>
                  .
                </>
              )}
            </span>
          </label>

          <button
            type="submit"
            disabled={loading || !legalAccepted}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--gold-hi))] py-3.5 text-base font-bold text-[hsl(var(--ink))] transition hover:opacity-90 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isAr ? 'تأكيد الطلب وتجهيز رسالة واتساب' : 'Confirm Order & Prepare WhatsApp'}</span>
          </button>
        </form>

        <aside className="h-fit space-y-4 rounded-2xl border border-[hsl(var(--gold-hi)/0.22)] bg-[hsl(var(--card))] p-6">
          <h2 className="font-display text-lg font-bold">
            {isAr ? 'ملخص السلة' : 'Order Summary'}
          </h2>
          <ul className="space-y-2.5 text-sm">
            {items.map((i) => {
              const lineTotal = bestPrice(i.slug, i.qty, i.unit) * i.qty;
              const uLabel = isAr ? UNIT_LABELS[i.unit]?.ar ?? i.unit : UNIT_LABELS[i.unit]?.en ?? i.unit;
              return (
                <li key={`${i.slug}-${i.unit}`} className="flex items-start justify-between gap-2">
                  <span>
                    {isAr ? i.nameAr : i.nameEn}{' '}
                    <span className="text-xs text-[hsl(var(--muted-foreground))]">
                      × {i.qty} {uLabel}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {fmt(lineTotal)} {isAr ? 'ر.س' : 'SAR'}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="space-y-1.5 border-t border-[hsl(var(--border))] pt-3 text-sm">
            <div className="flex justify-between">
              <span>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</span>
              <span className="tabular-nums">{fmt(subtotal)} {isAr ? 'ر.س' : 'SAR'}</span>
            </div>
            <div className="flex justify-between text-[hsl(var(--muted-foreground))]">
              <span>{isAr ? 'ضريبة القيمة المضافة 15%' : 'VAT 15%'}</span>
              <span className="tabular-nums">{fmt(vat)} {isAr ? 'ر.س' : 'SAR'}</span>
            </div>
            <div className="flex justify-between border-t border-[hsl(var(--border))] pt-2 text-lg font-bold">
              <span>{isAr ? 'الإجمالي' : 'Total'}</span>
              <span className="tabular-nums text-[hsl(var(--gold-hi))]">
                {fmt(total)} {isAr ? 'ر.س' : 'SAR'}
              </span>
            </div>
          </div>

          <a
            href={liveWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#123020] py-3 text-sm font-bold text-[#7CF4A8] transition hover:bg-[#173D29]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            <span>{isAr ? 'إرسال الملخص عبر واتساب' : 'Send Summary via WhatsApp'}</span>
          </a>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  type = 'text',
  textarea,
  placeholder,
  dir,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
  textarea?: boolean;
  placeholder?: string;
  dir?: 'rtl' | 'ltr';
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          placeholder={placeholder}
          className="w-full rounded-lg border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 py-2 text-sm outline-none focus:border-[hsl(var(--gold-hi))]"
        />
      ) : (
        <input
          type={type}
          dir={dir}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-lg border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 py-2.5 text-sm outline-none focus:border-[hsl(var(--gold-hi))] ${
            dir === 'ltr' ? 'text-start' : ''
          }`}
        />
      )}
    </label>
  );
}
