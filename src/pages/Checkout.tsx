import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  PackageSearch,
  Printer,
  RotateCcw,
  Truck,
  User,
} from 'lucide-react';
import { useCart, type CartItem } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import type { SavedAddress } from '@/portal/pages/Addresses';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { bestPrice, UNIT_LABELS, VAT_RATE } from '@/data/pricing';
import {
  buildOrderEmailUrl,
  buildOrderWhatsAppText,
  buildOrderWhatsAppUrl,
} from '@/lib/whatsappOrder';
import { brand } from '@/lib/brand';
import { loadRecentOrders, saveRecentOrder } from '@/lib/recentOrders';
import {
  calculateShipping,
  clearBuyerProfile,
  loadSavedBuyerProfile,
  recordCouponUsage,
  saveBuyerProfile,
} from '@/lib/checkoutHelpers';
import { CouponInputBox } from '@/components/commerce/CouponInputBox';
import {
  PrintableInvoiceModal,
  type PrintableInvoiceData,
} from '@/components/commerce/PrintableInvoiceModal';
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
  payment_method: z.enum(['sales_coordination', 'bank_transfer', 'cash_on_delivery']),
});

type CheckoutPaymentMethod = 'sales_coordination' | 'bank_transfer' | 'cash_on_delivery';

type ConfirmedOrder = {
  ref: string;
  createdAt: string;
  persistedInDb: boolean;
  items: CartItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  vat: number;
  total: number;
  whatsappUrl: string;
  whatsappText: string;
  emailUrl: string;
  contactName: string;
  companyName?: string;
  phone: string;
  city: string;
  address: string;
  paymentMethod: CheckoutPaymentMethod;
};

const QUICK_CITIES_AR = ['جدة', 'الرياض', 'الدمام', 'مكة المكرمة', 'المدينة المنورة', 'الخبر'];
const QUICK_CITIES_EN = ['Jeddah', 'Riyadh', 'Dammam', 'Makkah', 'Madinah', 'Khobar'];

function generateOrderRef(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `NKH-${num}`;
}

function addressBookKey(userId?: string | null): string {
  return `palm-portal-addresses-v1:${userId || 'guest'}`;
}

function loadSavedAddresses(userId?: string | null): SavedAddress[] {
  const keys = userId ? [addressBookKey(userId), addressBookKey(null)] : [addressBookKey(null)];
  const merged: SavedAddress[] = [];
  const seen = new Set<string>();
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as SavedAddress[];
      if (!Array.isArray(parsed)) continue;
      for (const addr of parsed) {
        if (!addr?.id || seen.has(addr.id)) continue;
        seen.add(addr.id);
        merged.push(addr);
      }
    } catch {
      /* ignore malformed storage */
    }
  }
  return merged;
}

function saveAddressToBook(
  userId: string | null | undefined,
  entry: {
    label: string;
    recipient: string;
    phone: string;
    city: string;
    address: string;
    notes?: string;
  },
) {
  const key = addressBookKey(userId);
  try {
    const raw = localStorage.getItem(key);
    const existing: SavedAddress[] = raw ? (JSON.parse(raw) as SavedAddress[]) : [];
    const list = Array.isArray(existing) ? existing : [];
    const normalizedAddr = entry.address.trim().toLowerCase();
    const normalizedCity = entry.city.trim().toLowerCase();
    const alreadyExists = list.some(
      (a) =>
        a.city.trim().toLowerCase() === normalizedCity &&
        `${a.district}${a.street ? ` — ${a.street}` : ''}`.trim().toLowerCase() === normalizedAddr,
    );
    if (alreadyExists) return;
    const parts = entry.address.split(/[،,—-]+/).map((p) => p.trim()).filter(Boolean);
    const nextItem: SavedAddress = {
      id: `addr-${Date.now().toString(36)}`,
      label: entry.label,
      recipient: entry.recipient,
      phone: entry.phone,
      city: entry.city,
      district: parts[0] || entry.address.trim(),
      street: parts.slice(1).join('، '),
      notes: entry.notes || undefined,
      isDefault: list.length === 0,
    };
    localStorage.setItem(key, JSON.stringify([nextItem, ...list]));
  } catch {
    /* ignore storage quota */
  }
}

export default function Checkout() {
  const { items, subtotal, coupon, discount, discountedSubtotal, add, clear } = useCart();
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const navigate = useNavigate();
  const recentOrders = loadRecentOrders();

  const initialSaved = loadSavedBuyerProfile();
  const [hasSavedProfile, setHasSavedProfile] = useState(
    Boolean(initialSaved?.contact_name || initialSaved?.phone || initialSaved?.city),
  );
  const [loading, setLoading] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(true);
  const [saveToAddressBook, setSaveToAddressBook] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [form, setForm] = useState({
    buyer_type: (initialSaved?.buyer_type ?? 'individual') as 'individual' | 'business',
    contact_name: initialSaved?.contact_name ?? '',
    phone: initialSaved?.phone ?? '',
    email: initialSaved?.email ?? user?.email ?? '',
    company_name: initialSaved?.company_name ?? '',
    city: initialSaved?.city ?? '',
    address: initialSaved?.address ?? '',
    notes: '',
    payment_method: 'sales_coordination' as CheckoutPaymentMethod,
  });

  useEffect(() => {
    setSavedAddresses(loadSavedAddresses(user?.id));
  }, [user?.id]);

  const applySavedAddress = (addr: SavedAddress) => {
    const fullAddress = [addr.district, addr.street].filter(Boolean).join(' — ');
    setSelectedAddressId(addr.id);
    setForm((f) => ({
      ...f,
      contact_name: addr.recipient || f.contact_name,
      phone: addr.phone || f.phone,
      city: addr.city || f.city,
      address: fullAddress || f.address,
      notes: addr.notes || f.notes,
    }));
    toast.success(
      isAr ? `تم تعبئة العنوان: ${addr.label}` : `Applied saved address: ${addr.label}`,
    );
  };

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', { maximumFractionDigits: 2 }).format(n);

  const quickCities = isAr ? QUICK_CITIES_AR : QUICK_CITIES_EN;

  const shipping = calculateShipping(discountedSubtotal, form.city, items);
  const taxableBase = Math.max(0, Math.round((discountedSubtotal + shipping.shippingFee) * 100) / 100);
  const checkoutVat = Math.round(taxableBase * VAT_RATE * 100) / 100;
  const grandTotal = Math.round((taxableBase + checkoutVat) * 100) / 100;

  const liveWhatsAppUrl = buildOrderWhatsAppUrl(items, subtotal, checkoutVat, grandTotal, isAr, {
    contactName: form.contact_name.trim() || undefined,
    phone: form.phone.trim() || undefined,
    companyName: form.buyer_type === 'business' ? form.company_name.trim() || undefined : undefined,
    city: form.city.trim() || undefined,
    address: form.address.trim() || undefined,
    paymentMethod: form.payment_method,
    notes: form.notes.trim() || undefined,
    couponCode: discount > 0 ? coupon?.code : undefined,
    discount: discount > 0 ? discount : undefined,
    shippingFee: shipping.shippingFee,
  });

  const handleClearSaved = () => {
    clearBuyerProfile();
    setHasSavedProfile(false);
    setForm((f) => ({
      ...f,
      buyer_type: 'individual',
      contact_name: '',
      phone: '',
      company_name: '',
      city: '',
      address: '',
    }));
    toast.success(isAr ? 'تم مسح بيانات التوصيل المحفوظة' : 'Saved delivery details cleared');
  };

  if (confirmed) {
    const invoicePayload: PrintableInvoiceData = {
      ref: confirmed.ref,
      createdAt: confirmed.createdAt,
      items: confirmed.items,
      subtotal: confirmed.subtotal,
      discount: confirmed.discount,
      couponCode: confirmed.couponCode,
      shippingFee: confirmed.shippingFee,
      vat: confirmed.vat,
      total: confirmed.total,
      contactName: confirmed.contactName,
      companyName: confirmed.companyName,
      phone: confirmed.phone,
      city: confirmed.city,
      address: confirmed.address,
      paymentMethod: confirmed.paymentMethod,
    };

    return (
      <div className="container max-w-2xl px-4 py-12" dir={isAr ? 'rtl' : 'ltr'}>
        <SeoHead
          title={isAr ? 'تم تسجيل طلب عرض السعر | فحم النخلة' : 'Quote Request Recorded | Palm Charcoal'}
          description={isAr ? 'تم استلام طلب عرض السعر بنجاح ويمكنك حفظه كملف PDF أو إرساله عبر واتساب أو البريد الإلكتروني.' : 'Your Palm Charcoal quote request has been recorded with PDF export, WhatsApp, and email handoff.'}
          noindex
        />
        <div className="rounded-2xl border border-[hsl(var(--gold-hi)/0.35)] bg-[hsl(var(--card))] p-6 text-center shadow-soft sm:p-10">
          <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-[hsl(var(--gold-hi))]" />
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {isAr ? 'تم تسجيل طلب عرض السعر بنجاح!' : 'Quote request submitted!'}
          </h1>
          <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
            {isAr
              ? `الرقم المرجعي: ${confirmed.ref} · التوصيل إلى ${confirmed.city}`
              : `Reference: ${confirmed.ref} · Delivery to ${confirmed.city}`}
          </p>
          {!confirmed.persistedInDb && (
            <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              {isAr
                ? 'وضع العرض المحلي: لم يتم ربط قاعدة البيانات في هذه البيئة. يرجى إرسال الطلب عبر واتساب أو البريد الرسمي لإتمام التنسيق.'
                : 'Local preview mode: no database connection is active in this environment. Please send the request via WhatsApp or official email.'}
            </p>
          )}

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

            <div className="mt-3 space-y-1.5 border-t border-[hsl(var(--border))] pt-3 text-xs text-[hsl(var(--muted-foreground))]">
              {confirmed.discount > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span>
                    {isAr ? 'خصم الكوبون' : 'Coupon Discount'}
                    {confirmed.couponCode ? ` (${confirmed.couponCode})` : ''}
                  </span>
                  <span className="font-semibold tabular-nums">
                    -{fmt(confirmed.discount)} {isAr ? 'ر.س' : 'SAR'}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{isAr ? 'الشحن والتوصيل' : 'Shipping'}</span>
                <span className="tabular-nums">
                  {confirmed.shippingFee === 0
                    ? isAr
                      ? 'مجاني'
                      : 'Free'
                    : `${fmt(confirmed.shippingFee)} ${isAr ? 'ر.س' : 'SAR'}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : 'VAT (15%)'}</span>
                <span className="tabular-nums">
                  {fmt(confirmed.vat)} {isAr ? 'ر.س' : 'SAR'}
                </span>
              </div>
            </div>

            <div className="mt-3 flex justify-between border-t border-[hsl(var(--border))] pt-3 text-base font-bold">
              <span>{isAr ? 'الإجمالي المستحق شامل الضريبة' : 'Grand Total (incl. 15% VAT)'}</span>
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
              className="flex items-center justify-center gap-2 rounded-xl bg-whatsapp-solid px-5 py-3.5 text-sm font-bold text-ivory transition hover:bg-whatsapp-solid-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              <span>{isAr ? 'إرسال الطلب عبر واتساب' : 'Send via WhatsApp'}</span>
            </a>
            <button
              type="button"
              onClick={() => setInvoiceOpen(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-[hsl(var(--gold-hi))] px-5 py-3.5 text-sm font-bold text-[hsl(var(--ink))] transition hover:opacity-90"
            >
              <Printer className="h-4 w-4" aria-hidden />
              <span>{isAr ? 'عرض / حفظ عرض السعر (PDF)' : 'View / Save Quote (PDF)'}</span>
            </button>
          </div>
          <div className="mt-3">
            <a
              href={confirmed.emailUrl}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[hsl(var(--gold-hi)/0.4)] bg-[hsl(var(--background))] px-4 py-2.5 text-xs font-semibold text-foreground transition hover:border-[hsl(var(--gold-hi))]"
            >
              <Mail className="h-3.5 w-3.5 text-[hsl(var(--gold-hi))]" aria-hidden />
              <span>
                {isAr
                  ? `إرسال عبر البريد الرسمي (${brand.footer.email})`
                  : `Send via Official Email (${brand.footer.email})`}
              </span>
            </a>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
              className="flex items-center justify-center gap-2 rounded-xl border border-[hsl(var(--gold-hi)/0.35)] px-4 py-2.5 text-xs font-semibold transition hover:bg-[hsl(var(--muted))]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ ملخص الطلب' : 'Copy Order Summary')}</span>
            </button>
            <Link
              to="/track"
              className="flex items-center justify-center gap-2 rounded-xl border border-[hsl(var(--border))] px-4 py-2.5 text-xs font-semibold transition hover:border-[hsl(var(--gold-hi)/0.45)]"
            >
              <PackageSearch className="h-3.5 w-3.5 text-[hsl(var(--gold-hi))]" aria-hidden />
              <span>{isAr ? 'تتبع حالة الطلب' : 'Track Your Order'}</span>
            </Link>
          </div>

          <Link
            to="/"
            className="mt-6 inline-block text-sm text-[hsl(var(--gold-hi))] underline underline-offset-4"
          >
            {isAr ? 'العودة للصفحة الرئيسية' : 'Back to Home'}
          </Link>
        </div>

        <PrintableInvoiceModal
          open={invoiceOpen}
          onOpenChange={setInvoiceOpen}
          isAr={isAr}
          invoice={invoicePayload}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container max-w-2xl px-4 py-14" dir={isAr ? 'rtl' : 'ltr'}>
        <SeoHead
          title={isAr ? 'طلب عرض سعر من السلة | فحم النخلة' : 'Quote Request | Palm Charcoal'}
          description={isAr ? 'أضف منتجات فحم النخلة إلى السلة أو استخدم منشئ عرض السعر لإصدار طلب رسمي.' : 'Add Palm Charcoal products to your cart or use the quote builder to submit a formal quote request.'}
          noindex
        />
        <div className="text-center">
          <h1 className="mb-2 font-display text-2xl font-bold">
            {isAr ? 'سلة طلب عرض السعر فارغة' : 'Your quote cart is empty'}
          </h1>
          <p className="text-sm text-muted-foreground mb-5">
            {isAr
              ? 'أضف المنتجات من المتجر أو احسب الكميات مباشرة في منشئ عرض السعر الرسمي.'
              : 'Add products from the store or calculate quantities directly in the Quote Builder.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="btn-gold rounded-xl px-6 py-3 font-bold"
            >
              {isAr ? 'تصفح المنتجات' : 'Browse products'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/quote')}
              className="rounded-xl border border-gold/45 px-6 py-3 font-semibold text-gold-ink hover:bg-gold/10 transition"
            >
              {isAr ? 'منشئ عرض السعر' : 'Quote Builder'}
            </button>
          </div>
        </div>

        {recentOrders.length > 0 && (
          <div className="mt-10 rounded-2xl border border-[hsl(var(--gold-hi)/0.25)] bg-[hsl(var(--card))] p-5">
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'طلباتك الأخيرة (إعادة طلب سريعة)' : 'Your Recent Orders (One-Tap Reorder)'}
            </h2>
            <div className="mt-4 space-y-3">
              {recentOrders.slice(0, 3).map((order) => (
                <div
                  key={order.ref}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-3.5"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[hsl(var(--gold-hi))]" dir="ltr">
                      {order.ref}
                    </p>
                    <p className="mt-0.5 text-xs text-[hsl(var(--muted-foreground))]">
                      {order.items.map((it) => `${isAr ? it.nameAr : it.nameEn} × ${it.qty}`).join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold tabular-nums">
                      {fmt(order.total)} {isAr ? 'ر.س' : 'SAR'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        for (const it of order.items) {
                          add({
                            slug: it.slug,
                            nameAr: it.nameAr,
                            nameEn: it.nameEn,
                            image: it.image,
                            unit: it.unit,
                            qty: it.qty,
                          });
                        }
                        toast.success(isAr ? 'تمت استعادة الطلب إلى السلة' : 'Order restored to cart');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[hsl(var(--gold-hi))] px-3 py-1.5 text-xs font-bold text-[hsl(var(--ink))]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                      <span>{isAr ? 'إعادة الطلب' : 'Reorder'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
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
    const snapshotCoupon = discount > 0 ? coupon : null;
    const snapshotDiscount = discount;
    const snapshotShippingFee = shipping.shippingFee;
    const snapshotVat = checkoutVat;
    const snapshotTotal = grandTotal;
    const createdAt = new Date().toISOString();
    const ref = generateOrderRef();
    const companyValue =
      form.buyer_type === 'business' && form.company_name.trim()
        ? form.company_name.trim()
        : isAr
          ? 'طلب أفراد'
          : 'Individual';

    try {
      let persistedRef = ref;
      let persistedInDb = false;

      if (isSupabaseConfigured) {
        const first = snapshotItems[0];
        const totalQty = snapshotItems.reduce((s, i) => s + i.qty, 0);
        const unitPrice = discountedSubtotal / Math.max(totalQty, 1);

        const pricingSnapshot = {
          currency: 'SAR',
          vat_rate: VAT_RATE,
          subtotal: Math.round(snapshotSubtotal * 100) / 100,
          coupon_code: snapshotCoupon?.code ?? null,
          discount_sar: Math.round(snapshotDiscount * 100) / 100,
          shipping_fee_sar: Math.round(snapshotShippingFee * 100) / 100,
          vat: Math.round(snapshotVat * 100) / 100,
          total: Math.round(snapshotTotal * 100) / 100,
          items: snapshotItems.map((i) => ({ slug: i.slug, qty: i.qty, unit: i.unit })),
          computed_at: createdAt,
          source: 'quote_only_checkout_v1',
          workflow: 'quote_only',
        };

        const insertRes = await supabase.from('orders').insert({
          user_id: user?.id ?? null,
          status: 'new',
          payment_status: 'unpaid',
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
          legal_accepted_at: createdAt,
        } as never);

        if (insertRes.error) {
          console.error('[checkout] order insert failed', insertRes.error);
          toast.error(
            isAr
              ? 'تعذر حفظ طلب عرض السعر في قاعدة البيانات. لم يتم تأكيد الطلب — يرجى المحاولة مرة أخرى أو التواصل عبر واتساب أو البريد الرسمي.'
              : 'Could not save your quote request to the database. Please retry or contact sales via WhatsApp or email.',
          );
          return;
        }

        persistedInDb = true;

        if (snapshotCoupon) {
          void recordCouponUsage(snapshotCoupon);
        }

        if (user?.id) {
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
          }
        }
      }

      // Auto-save buyer delivery profile for faster future checkouts
      saveBuyerProfile({
        buyer_type: form.buyer_type,
        contact_name: form.contact_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        company_name: form.company_name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
      });

      if (saveToAddressBook) {
        saveAddressToBook(user?.id, {
          label:
            form.buyer_type === 'business' && form.company_name.trim()
              ? form.company_name.trim()
              : `${form.city.trim()} — ${form.contact_name.trim()}`,
          recipient: form.contact_name.trim(),
          phone: form.phone.trim(),
          city: form.city.trim(),
          address: form.address.trim(),
          notes: form.notes.trim() || undefined,
        });
        setSavedAddresses(loadSavedAddresses(user?.id));
      }

      // Persist full order locally for Recent Orders, Reorder, Track, and Printable Receipt
      saveRecentOrder({
        ref: persistedRef,
        createdAt,
        subtotal: snapshotSubtotal,
        discount: snapshotDiscount,
        couponCode: snapshotCoupon?.code,
        shippingFee: snapshotShippingFee,
        vat: snapshotVat,
        total: snapshotTotal,
        city: form.city.trim(),
        address: form.address.trim(),
        companyName: form.buyer_type === 'business' ? form.company_name.trim() || undefined : undefined,
        contactName: form.contact_name.trim(),
        phone: form.phone.trim(),
        paymentMethod: form.payment_method,
        status: 'new',
        items: snapshotItems,
      });

      const meta = {
        ref: persistedRef,
        contactName: form.contact_name.trim(),
        phone: form.phone.trim(),
        companyName: form.buyer_type === 'business' ? form.company_name.trim() || undefined : undefined,
        city: form.city.trim(),
        address: form.address.trim(),
        paymentMethod: form.payment_method,
        notes: form.notes.trim() || undefined,
        couponCode: snapshotCoupon?.code,
        discount: snapshotDiscount,
        shippingFee: snapshotShippingFee,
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
      const emailUrl = buildOrderEmailUrl(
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
        createdAt,
        persistedInDb,
        items: snapshotItems,
        subtotal: snapshotSubtotal,
        discount: snapshotDiscount,
        couponCode: snapshotCoupon?.code,
        shippingFee: snapshotShippingFee,
        vat: snapshotVat,
        total: snapshotTotal,
        whatsappUrl,
        whatsappText,
        emailUrl,
        contactName: form.contact_name.trim(),
        companyName: form.buyer_type === 'business' ? form.company_name.trim() || undefined : undefined,
        phone: form.phone.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        paymentMethod: form.payment_method,
      });
      toast.success(
        persistedInDb
          ? isAr
            ? 'تم حفظ طلب عرض السعر بنجاح — عرض PDF وروابط المبيعات جاهزة'
            : 'Quote request saved — PDF quote and sales links ready'
          : isAr
            ? 'تم تجهيز طلب عرض السعر محلياً — يرجى إرساله عبر واتساب أو البريد الرسمي'
            : 'Quote draft prepared locally — send it via WhatsApp or official email',
      );
    } catch {
      toast.error(isAr ? 'تعذر إتمام الطلب، يمكنك إرساله مباشرة عبر واتساب' : 'Could not submit online — use WhatsApp below');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container max-w-5xl px-4 py-10" dir={isAr ? 'rtl' : 'ltr'}>
      <SeoHead
        title={isAr ? 'طلب عرض سعر وتنسيق الطلب | فحم النخلة' : 'Quote Request & Order Coordination | Palm Charcoal'}
        description={isAr ? 'أرسل طلب عرض سعر رسمي واحفظه كملف PDF مع إمكانية التنسيق المباشر مع فريق المبيعات خارج الموقع.' : 'Submit a formal quote request with PDF export and offline payment coordination with our sales team.'}
        noindex
      />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
            {isAr ? 'نظام عروض الأسعار — بدون دفع إلكتروني' : 'Quote-Only — No Online Payment'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold">
            {isAr ? 'إرسال طلب عرض سعر' : 'Submit Quote Request'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {hasSavedProfile && (
            <button
              type="button"
              onClick={handleClearSaved}
              className="text-xs text-[hsl(var(--muted-foreground))] underline underline-offset-4 hover:text-foreground"
            >
              {isAr ? 'مسح البيانات المحفوظة' : 'Clear saved info'}
            </button>
          )}
          <a
            href={liveWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-whatsapp/50 bg-whatsapp-surface px-4 py-2.5 text-sm font-bold text-whatsapp-ink transition hover:bg-whatsapp-surface-hover"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            <span>{isAr ? 'اختصار: اطلب عبر واتساب مباشرة' : 'Shortcut: Order via WhatsApp'}</span>
          </a>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr,380px]">
        <form
          onSubmit={submit}
          noValidate
          className="space-y-5 rounded-2xl border border-[hsl(var(--gold-hi)/0.22)] bg-[hsl(var(--card))] p-5 sm:p-7"
        >
          {/* Individual vs Business toggle */}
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

          {/* Saved Addresses Picker from Customer Portal */}
          {savedAddresses.length > 0 && (
            <div className="rounded-xl border border-[hsl(var(--gold-hi)/0.28)] bg-[hsl(var(--background)/0.7)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <MapPin className="h-3.5 w-3.5 text-[hsl(var(--gold-hi))]" aria-hidden />
                  <span>{isAr ? 'اختر من عناوينك المحفوظة' : 'Choose from saved addresses'}</span>
                </div>
                <Link
                  to="/portal/addresses"
                  className="text-[11px] text-[hsl(var(--gold-hi))] hover:underline underline-offset-4"
                >
                  {isAr ? 'إدارة العناوين' : 'Manage addresses'}
                </Link>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {savedAddresses.map((addr) => {
                  const active = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      aria-pressed={active}
                      className={`text-start rounded-xl border p-3 transition min-h-[44px] ${
                        active
                          ? 'border-[hsl(var(--gold-hi))] bg-[hsl(var(--gold-hi)/0.14)]'
                          : 'border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--gold-hi)/0.5)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground truncate">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="rounded-full bg-[hsl(var(--gold-hi)/0.15)] px-2 py-0.5 text-[10px] font-semibold text-[hsl(var(--gold-hi))] shrink-0">
                            {isAr ? 'افتراضي' : 'Default'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))] truncate">
                        {addr.city} — {addr.district}
                        {addr.street ? `، ${addr.street}` : ''}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[hsl(var(--muted-foreground))] truncate">
                        {addr.recipient} · <span dir="ltr">{addr.phone}</span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
            <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
              {isAr
                ? `${shipping.zoneAr} · المدة المتوقعة: ${shipping.etaAr}`
                : `${shipping.zoneEn} · Estimated: ${shipping.etaEn}`}
            </p>
          </div>

          <Field
            label={isAr ? 'الحي والعنوان التفصيلي' : 'District & delivery address'}
            value={form.address}
            onChange={(v) => {
              setSelectedAddressId(null);
              setForm((f) => ({ ...f, address: v }));
            }}
            placeholder={isAr ? 'الحي، الشارع، رقم المبنى أو المعلم القريب' : 'District, street, building or landmark'}
            required
          />

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[hsl(var(--muted-foreground))]">
            <input
              type="checkbox"
              checked={saveToAddressBook}
              onChange={(e) => setSaveToAddressBook(e.target.checked)}
              className="h-4 w-4 rounded accent-[hsl(var(--gold-hi))]"
            />
            <span>
              {isAr
                ? 'حفظ هذا العنوان في دفتر العناوين لتسريع الطلبات القادمة'
                : 'Save this address to my address book for faster future orders'}
            </span>
          </label>

          {/* Offline payment coordination cards */}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">
              {isAr ? 'آلية الدفع المفضلة (يُنسَّق خارج الموقع)' : 'Preferred payment option (coordinated offline)'}
            </legend>
            <p className="mb-3 rounded-lg border border-[hsl(var(--gold-hi)/0.25)] bg-[hsl(var(--gold-hi)/0.08)] px-3 py-2 text-xs leading-relaxed text-foreground">
              {isAr
                ? 'الدفع الإلكتروني عبر الموقع غير مفعل. يتم تسجيل طلب عرض سعر فقط، ثم يتواصل معك فريق المبيعات لتأكيد السعر النهائي وتنسيق الدفع خارج الموقع.'
                : 'Online payment is disabled. Submitting this form creates a quote request only; our sales team will confirm final pricing and coordinate payment offline.'}
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { id: 'sales_coordination', icon: MessageCircle, ar: 'التنسيق مع المبيعات', en: 'Sales coordination' },
                { id: 'bank_transfer', icon: Landmark, ar: 'تحويل بنكي رسمي', en: 'Bank transfer' },
                { id: 'cash_on_delivery', icon: Truck, ar: 'عند الاستلام', en: 'Cash on delivery' },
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
                        payment_method: m.id as CheckoutPaymentMethod,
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
            className="btn-gold flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-bold transition disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isAr ? 'إرسال طلب عرض السعر وإصدار PDF' : 'Submit Quote Request & Issue PDF'}</span>
          </button>
        </form>

        <aside className="h-fit space-y-4 rounded-2xl border border-[hsl(var(--gold-hi)/0.22)] bg-[hsl(var(--card))] p-6">
          <h2 className="font-display text-lg font-bold">
            {isAr ? 'ملخص السلة' : 'Order Summary'}
          </h2>

          {/* Free-shipping meter */}
          <div className="space-y-1.5 border-b border-[hsl(var(--border))] pb-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5">
                <Truck
                  className={`h-3.5 w-3.5 shrink-0 ${
                    shipping.isFreeShipping ? 'text-emerald-500' : 'text-[hsl(var(--gold-hi))]'
                  }`}
                  aria-hidden
                />
                {shipping.isFreeShipping ? (
                  <span className="font-semibold text-emerald-500">
                    {isAr ? 'شحن مجاني مفعّل لطلبك' : 'Free shipping unlocked'}
                  </span>
                ) : (
                  <span className="text-[hsl(var(--muted-foreground))]">
                    {isAr
                      ? `متبقي ${fmt(shipping.remainingForFree)} ر.س للشحن المجاني`
                      : `${fmt(shipping.remainingForFree)} SAR away from free shipping`}
                  </span>
                )}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[hsl(var(--muted-foreground))]">
                {shipping.progressPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[hsl(var(--muted))]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  shipping.isFreeShipping ? 'bg-emerald-500' : 'bg-[hsl(var(--gold-hi))]'
                }`}
                style={{ width: `${shipping.progressPercent}%` }}
              />
            </div>
          </div>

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

          {/* Live Admin Coupon Box */}
          <div className="border-t border-[hsl(var(--border))] pt-3">
            <CouponInputBox isAr={isAr} />
          </div>

          <div className="space-y-1.5 border-t border-[hsl(var(--border))] pt-3 text-sm">
            <div className="flex justify-between">
              <span>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</span>
              <span className="tabular-nums">
                {fmt(subtotal)} {isAr ? 'ر.س' : 'SAR'}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-500">
                <span>
                  {isAr ? 'خصم الكوبون' : 'Coupon Discount'}
                  {coupon?.code ? ` (${coupon.code})` : ''}
                </span>
                <span className="font-semibold tabular-nums">
                  -{fmt(discount)} {isAr ? 'ر.س' : 'SAR'}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[hsl(var(--muted-foreground))]">
              <span>{isAr ? 'الشحن والتوصيل' : 'Shipping'}</span>
              <span className={`tabular-nums ${shipping.isFreeShipping ? 'font-semibold text-emerald-500' : ''}`}>
                {shipping.isFreeShipping
                  ? isAr
                    ? 'مجاني'
                    : 'Free'
                  : `${fmt(shipping.shippingFee)} ${isAr ? 'ر.س' : 'SAR'}`}
              </span>
            </div>
            <div className="flex justify-between text-[hsl(var(--muted-foreground))]">
              <span>{isAr ? 'ضريبة القيمة المضافة 15%' : 'VAT 15%'}</span>
              <span className="tabular-nums">
                {fmt(checkoutVat)} {isAr ? 'ر.س' : 'SAR'}
              </span>
            </div>
            <div className="flex justify-between border-t border-[hsl(var(--border))] pt-2 text-lg font-bold">
              <span>{isAr ? 'الإجمالي' : 'Total'}</span>
              <span className="tabular-nums text-gold-ink">
                {fmt(grandTotal)} {isAr ? 'ر.س' : 'SAR'}
              </span>
            </div>
          </div>

          <a
            href={liveWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-whatsapp/50 bg-whatsapp-surface py-3 text-sm font-bold text-whatsapp-ink transition hover:bg-whatsapp-surface-hover"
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
