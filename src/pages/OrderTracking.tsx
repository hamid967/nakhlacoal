import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import {
  loadRecentOrders,
  RECENT_ORDERS_EVENT,
  type RecentOrder,
} from '@/lib/recentOrders';
import { useCart } from '@/contexts/CartContext';
import { UNIT_LABELS } from '@/data/pricing';
import { toast } from 'sonner';
import { waLink } from '@/lib/brand';
import { numberLocale, tx } from '@/i18n/tx';

interface TrackedOrder {
  ref: string;
  status: string;
  createdAt: string;
  contactName?: string;
  companyName?: string;
  phone?: string;
  city?: string;
  totalSar?: number;
  productSummary?: string;
  items?: RecentOrder['items'];
  source: 'supabase' | 'local';
}

const STAGES_AR = [
  { label: 'تم الاستلام', desc: 'تم تسجيل الطلب في النظام' },
  { label: 'التأكيد والتجهيز', desc: 'تجهيز وتغليف الفحم للشحن' },
  { label: 'تم الشحن', desc: 'الشحنة في طريقها إليك' },
  { label: 'تم التسليم', desc: 'وصلت الشحنة بنجاح' },
];

const STAGES_EN = [
  { label: 'Received', desc: 'Order registered' },
  { label: 'Confirmed', desc: 'Packing & preparing' },
  { label: 'Shipped', desc: 'On the way to you' },
  { label: 'Delivered', desc: 'Completed' },
];

function statusToStageIndex(status: string): number {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'delivered':
      return 3;
    case 'shipped':
    case 'in_transit':
      return 2;
    case 'confirmed':
    case 'contacted':
    case 'preparing':
    case 'processing':
      return 1;
    default:
      return 0;
  }
}

function normalizePhoneTail(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

function mapRecentToTracked(o: RecentOrder): TrackedOrder {
  return {
    ref: o.ref,
    status: o.status || 'new',
    createdAt: o.createdAt,
    contactName: o.contactName,
    phone: o.phone,
    city: o.city,
    totalSar: o.total,
    items: o.items,
    source: 'local',
  };
}

export default function OrderTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const { add, setOpen } = useCart();

  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>(() => loadRecentOrders());
  const [query, setQuery] = useState(id ?? '');
  const [searching, setSearching] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [results, setResults] = useState<TrackedOrder[]>([]);
  const [selectedRef, setSelectedRef] = useState<string | null>(id ?? null);
  const [waybillOpen, setWaybillOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const sync = () => setRecentOrders(loadRecentOrders());
    window.addEventListener(RECENT_ORDERS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RECENT_ORDERS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const runSearch = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) {
        setResults([]);
        setSearchedOnce(false);
        return;
      }

      setSearching(true);
      setSearchedOnce(true);

      const cleanUpper = trimmed.toUpperCase();
      const phoneTail = normalizePhoneTail(trimmed);
      const looksLikePhone = /^\+?\d[\d\s-]{7,}$/.test(trimmed);

      const localList = loadRecentOrders();
      const localMatches = localList
        .filter((o) => {
          if (o.ref.toUpperCase().includes(cleanUpper)) return true;
          if (looksLikePhone && o.phone && normalizePhoneTail(o.phone) === phoneTail) return true;
          return false;
        })
        .map(mapRecentToTracked);

      const mergedMap = new Map<string, TrackedOrder>();
      for (const item of localMatches) {
        mergedMap.set(item.ref.toUpperCase(), item);
      }

      // Query Supabase orders table when configured (matches by order id prefix or phone tail)
      if (isSupabaseConfigured) {
        try {
          let dbRows: Array<Record<string, unknown>> = [];

          if (looksLikePhone && phoneTail.length >= 8) {
            const { data } = await supabase
              .from('orders')
              .select('id, company_name, contact_name, phone, product_type, quantity, unit, status, city, created_at')
              .ilike('phone', `%${phoneTail}%`)
              .order('created_at', { ascending: false })
              .limit(10);
            if (Array.isArray(data)) dbRows = data as Array<Record<string, unknown>>;
          } else {
            const stripped = trimmed.replace(/^NK-/i, '').replace(/^#/, '');
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(stripped);
            if (isUuid) {
              const { data } = await supabase
                .from('orders')
                .select('id, company_name, contact_name, phone, product_type, quantity, unit, status, city, created_at')
                .eq('id', stripped)
                .limit(5);
              if (Array.isArray(data)) dbRows = data as Array<Record<string, unknown>>;
            }
          }

          for (const row of dbRows) {
            const rowId = String(row.id ?? '');
            const ref = `NK-${rowId.slice(0, 8).toUpperCase()}`;
            const existing = mergedMap.get(ref) ?? mergedMap.get(rowId.toUpperCase());
            mergedMap.set(ref, {
              ref,
              status: String(row.status ?? 'new'),
              createdAt: String(row.created_at ?? new Date().toISOString()),
              contactName: (row.contact_name as string) || existing?.contactName,
              companyName: (row.company_name as string) || undefined,
              phone: (row.phone as string) || existing?.phone,
              city: (row.city as string) || existing?.city,
              totalSar: existing?.totalSar,
              productSummary: row.product_type
                ? `${row.product_type} — ${row.quantity ?? 1} ${row.unit ?? ''}`.trim()
                : undefined,
              items: existing?.items,
              source: 'supabase',
            });
          }
        } catch {
          // Gracefully rely on local recent orders when RLS restricts unauthenticated lookup
        }
      }

      const finalList = Array.from(mergedMap.values());
      setResults(finalList);
      if (finalList.length > 0) {
        setSelectedRef(finalList[0].ref);
      } else {
        setSelectedRef(null);
      }
      setSearching(false);
    },
    [],
  );

  // Run lookup automatically if URL has /track/:id, or preselect latest saved order
  useEffect(() => {
    if (id) {
      setQuery(id);
      runSearch(id);
    } else if (recentOrders.length > 0 && !searchedOnce) {
      const mapped = recentOrders.map(mapRecentToTracked);
      setResults(mapped);
      setSelectedRef(mapped[0].ref);
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeOrder = useMemo(
    () => results.find((r) => r.ref === selectedRef) ?? results[0] ?? null,
    [results, selectedRef],
  );

  const stages = isAr ? STAGES_AR : tx(STAGES_EN);
  const isCancelled = activeOrder?.status?.toLowerCase() === 'cancelled';
  const stageIndex = activeOrder ? statusToStageIndex(activeOrder.status) : 0;
  const progressPct = (stageIndex / (stages.length - 1)) * 100;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    runSearch(query);
  };

  const handleSelectSaved = (order: RecentOrder) => {
    setQuery(order.ref);
    const tracked = mapRecentToTracked(order);
    setResults((prev) => {
      const exists = prev.some((r) => r.ref === order.ref);
      return exists ? prev : [tracked, ...prev];
    });
    setSelectedRef(order.ref);
    navigate(`/track/${encodeURIComponent(order.ref)}`, { replace: true });
    runSearch(order.ref);
  };

  const handleReorder = (order: TrackedOrder) => {
    if (!order.items || order.items.length === 0) return;
    for (const item of order.items) {
      add({
        slug: item.slug,
        nameAr: item.nameAr,
        nameEn: item.nameEn,
        unit: item.unit,
        qty: item.qty,
        image: item.image,
      });
    }
    setOpen(true);
    toast.success(isAr ? 'تمت إضافة أصناف الطلب إلى السلة' : tx('Order items added to cart'));
  };

  const buildWhatsAppHelpUrl = (order?: TrackedOrder | null) => {
    const refText = order?.ref || query.trim() || 'غير محدد';
    const text = isAr
      ? `مرحباً فحم النخلة، أرغب بالاستفسار عن حالة الطلب رقم: ${refText}${order?.city ? `\nالمدينة: ${order.city}` : ''}${order?.totalSar ? `\nالإجمالي: ${order.totalSar} ر.س` : ''}`
      : `Hello Palm Charcoal, I'd like an update on order #${refText}`;
    return waLink(text);
  };

  return (
    <>
      <SeoHead
        title={isAr ? 'تتبع الطلب — فحم النخلة' : tx('Track Order — Palm Charcoal')}
        description={
          isAr
            ? 'تتبّع حالة طلبك من فحم النخلة برقم الطلب أو رقم الجوال، أو استعرض طلباتك الأخيرة المحفوظة فوراً.'
            : tx('Track your Palm Charcoal order status by order number or phone, or view your recent saved orders.')
        }
        noindex
      />

      <div className="relative overflow-hidden py-20 sm:py-24" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container max-w-4xl space-y-8 relative">
          {/* Header */}
          <header className="space-y-2">
            <span className="text-xs uppercase tracking-[0.28em] text-gold-ink">
              {isAr ? 'تتبع الطلبات والشحن' : tx('ORDER TRACKING')}
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl text-foreground">
              {isAr ? 'تتبع طلبك لحظة بلحظة' : tx('Track Your Order')}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              {isAr
                ? 'أدخل رقم الطلب أو رقم الجوال للتحقق من حالة التجهيز والشحن، أو اختر مباشرة من طلباتك الأخيرة المحفوظة على هذا الجهاز.'
                : tx('Enter your order reference or phone number to check status, or select from your recent saved orders.')}
            </p>
          </header>

          {/* Search Bar */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-gold/25 bg-card/80 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'رقم الطلب (مثال: NK-2026...) أو رقم الجوال (05xxxxxxxx)'
                    : tx('Order number (e.g. NK-...) or phone (05xxxxxxxx)')
                }
                className="w-full h-11 rounded-xl border border-border bg-background ps-10 pe-4 text-sm text-foreground focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="btn-gold h-11 px-6 justify-center disabled:opacity-50"
            >
              {searching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isAr ? 'جارٍ البحث...' : tx('Searching...')}
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  {isAr ? 'تتبع الطلب' : tx('Track')}
                </>
              )}
            </button>
          </form>

          {/* Saved Recent Orders Quick Strip */}
          {recentOrders.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gold-ink" />
                  {isAr ? 'طلباتك الأخيرة على هذا الجهاز' : tx('Your Recent Orders on This Device')}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {recentOrders.length} {isAr ? 'طلب' : tx('orders')}
                </span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentOrders.slice(0, 6).map((ro) => {
                  const selected = activeOrder?.ref === ro.ref;
                  return (
                    <button
                      key={ro.ref}
                      type="button"
                      onClick={() => handleSelectSaved(ro)}
                      className={`text-start rounded-xl border p-3.5 transition ${
                        selected
                          ? 'border-gold bg-gold/10'
                          : 'border-border bg-card/60 hover:border-gold/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-gold-ink" dir="ltr">
                          #{ro.ref}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(ro.createdAt).toLocaleDateString(numberLocale(), {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1.5 truncate">
                        {ro.items.map((it) => `${isAr ? it.nameAr : tx(it.nameEn)} ×${it.qty}`).join('، ')}
                      </div>
                      <div className="flex items-center justify-between mt-2 text-xs font-semibold text-foreground">
                        <span>{ro.city || (isAr ? 'توصيل سريع' : tx('Delivery'))}</span>
                        <span className="text-gold-ink">{Math.round(ro.total)} {isAr ? 'ر.س' : tx('SAR')}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Active Order Tracking Details */}
          {activeOrder ? (
            <section className="rounded-2xl border border-gold/25 bg-card/85 p-6 sm:p-8 space-y-8 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-lg sm:text-xl font-bold text-gold-ink" dir="ltr">
                      #{activeOrder.ref}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        isCancelled
                          ? 'bg-destructive/15 text-destructive'
                          : 'bg-emerald/15 text-emerald dark:text-gold-hi'
                      }`}
                    >
                      {isCancelled ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {isCancelled
                        ? isAr ? 'ملغي' : tx('Cancelled')
                        : stages[stageIndex].label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isAr ? 'تاريخ الطلب:' : tx('Ordered:')}{' '}
                    {new Date(activeOrder.createdAt).toLocaleString(numberLocale())}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWaybillOpen(true)}
                    className="btn-ghost-gold text-xs py-2 px-3.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {isAr ? 'طباعة بوليصة الشحن' : tx('Print Waybill')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const url = `${window.location.origin}/track/${encodeURIComponent(activeOrder.ref)}`;
                      try {
                        await navigator.clipboard.writeText(url);
                        setCopiedLink(true);
                        toast.success(isAr ? 'تم نسخ رابط التتبع' : tx('Tracking link copied'));
                        setTimeout(() => setCopiedLink(false), 1800);
                      } catch {
                        toast.error(isAr ? 'تعذر نسخ الرابط' : tx('Could not copy link'));
                      }
                    }}
                    className="btn-ghost-gold text-xs py-2 px-3.5"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isAr ? 'نسخ الرابط' : tx('Copy Link')}
                  </button>
                  {activeOrder.items && activeOrder.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleReorder(activeOrder)}
                      className="btn-ghost-gold text-xs py-2 px-3.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isAr ? 'إعادة الطلب' : tx('Reorder')}
                    </button>
                  )}
                  <a
                    href={waLink(
                      isAr
                        ? `مرحباً فحم النخلة، أرغب بتفعيل إشعارات واتساب الفورية لتحديثات الطلب رقم #${activeOrder.ref}${activeOrder.city ? ` (${activeOrder.city})` : ''} — المرحلة الحالية: ${stages[stageIndex].label}.`
                        : `Hello Palm Charcoal, please enable instant WhatsApp status alerts for order #${activeOrder.ref}${activeOrder.city ? ` (${activeOrder.city})` : ''} — Current stage: ${stages[stageIndex].label}.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold text-xs py-2 px-3.5"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {isAr ? 'إشعارات واتساب الفورية' : tx('WhatsApp Alerts')}
                  </a>
                </div>
              </div>

              {/* 4-Stage Progress Bar */}
              {!isCancelled && (
                <div className="space-y-4">
                  <div className="relative pt-1">
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gold transition-all duration-500"
                        style={{ width: `${Math.max(8, progressPct)}%` }}
                      />
                    </div>
                  </div>
                  <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {stages.map((st, idx) => {
                      const done = idx <= stageIndex;
                      const current = idx === stageIndex;
                      return (
                        <li
                          key={st.label}
                          className={`rounded-xl border p-3 transition ${
                            current
                              ? 'border-gold bg-gold/10'
                              : done
                                ? 'border-gold/30 bg-background/60'
                                : 'border-border/60 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <span
                              className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                                done
                                  ? 'bg-gold text-dark font-bold'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            {st.label}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                            {st.desc}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {/* Order Summary & Shipping Details */}
              <div className="grid md:grid-cols-2 gap-5">
                <div className="rounded-xl border border-border bg-background/60 p-5 space-y-3">
                  <h3 className="font-semibold text-sm flex items-center gap-2 text-foreground">
                    <Package className="w-4 h-4 text-gold-ink" />
                    {isAr ? 'تفاصيل الأصناف' : tx('Order Items')}
                  </h3>

                  {activeOrder.items && activeOrder.items.length > 0 ? (
                    <ul className="divide-y divide-border/60 text-sm">
                      {activeOrder.items.map((it) => (
                        <li
                          key={`${it.slug}-${it.unit}`}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-foreground">
                            {isAr ? it.nameAr : tx(it.nameEn)}{' '}
                            <span className="text-xs text-muted-foreground">
                              ({UNIT_LABELS[it.unit]?.[isAr ? 'ar' : 'en'] ?? it.unit})
                            </span>
                          </span>
                          <span className="font-mono text-xs text-gold-ink">×{it.qty}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {activeOrder.productSummary ||
                        (isAr ? 'طلب فحم النخلة الطبيعي' : tx('Palm Charcoal order'))}
                    </p>
                  )}

                  {typeof activeOrder.totalSar === 'number' && (
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-sm font-bold">
                      <span>{isAr ? 'الإجمالي شامل الضريبة' : tx('Total (VAT incl.)')}</span>
                      <span className="text-gold-ink">
                        {Math.round(activeOrder.totalSar)} {isAr ? 'ر.س' : tx('SAR')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-5 space-y-3">
                  <h3 className="font-semibold text-sm flex items-center gap-2 text-foreground">
                    <Truck className="w-4 h-4 text-gold-ink" />
                    {isAr ? 'بيانات التوصيل والتواصل' : tx('Delivery & Contact')}
                  </h3>
                  <dl className="space-y-2 text-sm">
                    {activeOrder.contactName && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">{isAr ? 'المستلم' : tx('Recipient')}</dt>
                        <dd className="font-medium text-foreground">{activeOrder.contactName}</dd>
                      </div>
                    )}
                    {activeOrder.city && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {isAr ? 'المدينة' : tx('City')}
                        </dt>
                        <dd className="font-medium text-foreground">{activeOrder.city}</dd>
                      </div>
                    )}
                    {activeOrder.phone && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" />
                          {isAr ? 'الجوال' : tx('Phone')}
                        </dt>
                        <dd className="font-mono text-foreground" dir="ltr">
                          {activeOrder.phone}
                        </dd>
                      </div>
                    )}
                  </dl>
                  <p className="text-xs text-muted-foreground pt-2 border-t border-border/60 leading-relaxed">
                    {isAr
                      ? 'لتحديث عنوان التوصيل أو طلب رقم بوليصة الشحن الفورية، اضغط زر الاستفسار عبر واتساب أعلاه.'
                      : tx('Need a carrier waybill update or address change? Tap WhatsApp Support above.')}
                  </p>
                </div>
              </div>
            </section>
          ) : searchedOnce && !searching ? (
            <div className="rounded-2xl border border-dashed border-gold/30 bg-card/60 p-8 text-center space-y-4">
              <Package className="w-10 h-10 mx-auto text-gold-ink opacity-70" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">
                  {isAr ? 'لم نجد طلباً مطابقاً بهذا الرقم' : tx('No matching order found')}
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  {isAr
                    ? 'تأكد من صحة رقم الطلب أو رقم الجوال، أو تواصل معنا مباشرة عبر واتساب وسنزودك بحالة شحنتك فوراً.'
                    : tx('Please double-check your order number or phone, or message us directly on WhatsApp for instant help.')}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <a
                  href={buildWhatsAppHelpUrl(null)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold"
                >
                  <MessageCircle className="w-4 h-4" />
                  {isAr ? 'تحقق من طلبي عبر واتساب' : tx('Check via WhatsApp')}
                </a>
                <Link to="/products" className="btn-ghost-gold">
                  <ShoppingBag className="w-4 h-4" />
                  {isAr ? 'تصفح المنتجات' : tx('Browse Products')}
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card/50 p-8 text-center space-y-3">
              <Truck className="w-10 h-10 mx-auto text-gold-ink opacity-60" />
              <h2 className="text-base font-semibold text-foreground">
                {isAr ? 'أدخل رقم طلبك أو جوالك للبدء' : tx('Enter your order number or phone to track')}
              </h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                {isAr
                  ? 'أي طلب تكمله من المتجر سيُحفظ تلقائياً هنا لتتمكن من متابعته أو إعادة طلبه بضغطة زر.'
                  : tx('Any order placed from this browser is automatically saved here for instant tracking and 1-tap reorder.')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Printable Shipping Waybill (AWB) Modal */}
      {waybillOpen && activeOrder && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/65 p-4 overflow-y-auto print:static print:bg-white print:p-0"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'بوليصة الشحن' : tx('Shipping Waybill')}
            className="w-full max-w-xl rounded-2xl border border-gold/40 bg-white text-neutral-900 shadow-2xl overflow-hidden print:border-0 print:shadow-none print:rounded-none"
          >
            <div className="flex items-center justify-between gap-3 bg-obsidian text-obsidian-foreground px-5 py-4 print:hidden">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-gold" />
                <span className="font-bold text-sm">
                  {isAr ? 'معاينة وطباعة بوليصة الشحن' : tx('Shipping Waybill Preview')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3.5 py-1.5 text-xs font-bold text-obsidian"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {isAr ? 'طباعة الآن' : tx('Print Now')}
                </button>
                <button
                  type="button"
                  onClick={() => setWaybillOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-ivory/10"
                  aria-label={isAr ? 'إغلاق' : tx('Close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Waybill Header */}
              <div className="flex items-start justify-between gap-4 border-b-2 border-neutral-900 pb-4">
                <div>
                  <div className="text-xl font-extrabold tracking-tight">
                    {isAr ? 'شركة فحم النخلة التجارية' : tx('Palm Charcoal Trading Co.')}
                  </div>
                  <div className="text-xs text-neutral-600 mt-0.5">
                    {isAr ? 'جدة — المملكة العربية السعودية' : tx('Jeddah, Saudi Arabia')}
                  </div>
                  <div className="text-[11px] font-mono text-neutral-600 mt-0.5" dir="ltr">
                    CR: 7011423162 · VAT: 314632743400003
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-[10px] uppercase tracking-widest text-neutral-500">
                    {isAr ? 'بوليصة شحن / AWB' : tx('SHIPPING WAYBILL')}
                  </div>
                  <div className="font-mono text-lg font-black mt-0.5" dir="ltr">
                    #{activeOrder.ref}
                  </div>
                  <div className="text-[11px] text-neutral-600">
                    {new Date(activeOrder.createdAt).toLocaleDateString(numberLocale())}
                  </div>
                </div>
              </div>

              {/* Barcode-style Reference Strip */}
              <div className="rounded-xl border border-dashed border-neutral-400 bg-neutral-50 px-4 py-3 text-center">
                <div className="font-mono text-xs tracking-[0.35em] font-bold text-neutral-900" dir="ltr">
                  |||| || ||| |||| {activeOrder.ref} |||| ||| || ||||
                </div>
                <div className="text-[11px] text-neutral-600 mt-1">
                  {isAr ? `المرحلة الحالية: ${stages[stageIndex].label}` : tx`Current Stage: ${stages[stageIndex].label}`}
                </div>
              </div>

              {/* Ship To / From */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-neutral-200 p-3.5 space-y-1">
                  <div className="font-bold text-neutral-500 uppercase text-[10px]">
                    {isAr ? 'المرسل (FROM)' : tx('SHIPPER (FROM)')}
                  </div>
                  <div className="font-bold text-sm">{isAr ? 'مستودع فحم النخلة الرئيسي' : tx('Palm Charcoal Hub')}</div>
                  <div className="text-neutral-600">{isAr ? 'جدة — سوق الفحم، البلد' : tx('Jeddah — Al Balad Hub')}</div>
                </div>
                <div className="rounded-xl border border-neutral-200 p-3.5 space-y-1">
                  <div className="font-bold text-neutral-500 uppercase text-[10px]">
                    {isAr ? 'المستلم (TO)' : tx('CONSIGNEE (TO)')}
                  </div>
                  <div className="font-bold text-sm">
                    {activeOrder.contactName || (isAr ? 'عميل فحم النخلة' : tx('Palm Charcoal Customer'))}
                  </div>
                  <div className="text-neutral-600">{activeOrder.city || (isAr ? 'المملكة العربية السعودية' : tx('Saudi Arabia'))}</div>
                  {activeOrder.phone && (
                    <div className="font-mono text-neutral-800" dir="ltr">
                      {activeOrder.phone}
                    </div>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div className="rounded-xl border border-neutral-200 overflow-hidden text-xs">
                <div className="bg-neutral-100 px-3.5 py-2 font-bold flex items-center justify-between">
                  <span>{isAr ? 'محتويات الشحنة' : tx('Shipment Contents')}</span>
                  <span>{isAr ? 'الكمية' : tx('Qty')}</span>
                </div>
                <div className="divide-y divide-neutral-200 px-3.5">
                  {activeOrder.items && activeOrder.items.length > 0 ? (
                    activeOrder.items.map((it) => (
                      <div key={`wb-${it.slug}-${it.unit}`} className="py-2 flex items-center justify-between gap-2">
                        <span>
                          {isAr ? it.nameAr : tx(it.nameEn)} ({UNIT_LABELS[it.unit]?.[isAr ? 'ar' : 'en'] ?? it.unit})
                        </span>
                        <span className="font-mono font-bold">×{it.qty}</span>
                      </div>
                    ))
                  ) : (
                    <div className="py-2 text-neutral-600">
                      {activeOrder.productSummary || (isAr ? 'شحنة فحم النخلة الطبيعي' : tx('Palm Charcoal Shipment'))}
                    </div>
                  )}
                </div>
                {typeof activeOrder.totalSar === 'number' && (
                  <div className="bg-neutral-50 px-3.5 py-2.5 border-t border-neutral-200 flex items-center justify-between font-bold text-sm">
                    <span>{isAr ? 'الإجمالي (شامل الضريبة)' : tx('Total Amount (VAT incl.)')}</span>
                    <span dir="ltr">{Math.round(activeOrder.totalSar)} SAR</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-2 border-t border-neutral-200">
                <span>{isAr ? 'توقيع المستلم: ___________________' : tx('Receiver Signature: ___________________')}</span>
                <span>{isAr ? 'يحفظ بعيداً عن الرطوبة' : tx('Keep Dry · Handle With Care')}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
